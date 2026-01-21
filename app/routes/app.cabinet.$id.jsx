// app/routes/app.cabinets.$id.jsx
import { useEffect, useState, useCallback, useMemo } from "react";
import { 
  useActionData, 
  useLoaderData, 
  useSubmit, 
  useNavigate, 
  useParams,
  useFetcher // Import useFetcher
} from "@remix-run/react";
import { json, redirect } from "@remix-run/node";
import {
  Page,
  Layout,
  Card,
  Button,
  BlockStack,
  Spinner,
  InlineStack,
  Box,
  Banner,
  TextField,
  Select,
  Checkbox,
  Divider,
  InlineGrid,
  Text,
  FormLayout,
  Badge,
  Tooltip,
  Thumbnail,
  DropZone,
  Modal,
} from "@shopify/polaris";
import { SaveIcon, XCircleIcon, NoteIcon, DeleteIcon, RefreshIcon, PlusIcon } from "@shopify/polaris-icons";
import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import ProductOptionManager from "../components/Cabinet/ProductOptionManager";
import ProductPricing from "../components/Cabinet/ProductPricing";
import ProductHardware from "../components/Cabinet/ProductHardware";

// --- CONSTANTS ---
const CABINET_STYLES = [
  { label: "Standard (W, H, D)", value: "Standard" },
  { label: "Corner (Left/Right W/D, H)", value: "Corner" },
];

const STYLE_DIMENSIONS = {
  Standard: [
    { id: 'width', label: 'Width' },
    { id: 'height', label: 'Height' },
    { id: 'depth', label: 'Depth' }
  ],
  Corner: [
    { id: 'leftWidth', label: 'Left Width' },
    { id: 'rightWidth', label: 'Right Width' },
    { id: 'height', label: 'Height' },
    { id: 'leftDepth', label: 'Left Depth' },
    { id: 'rightDepth', label: 'Right Depth' }
  ]
};

// --- LOADER ---
export const loader = async ({ request, params }) => {
  try {
    await authenticate.admin(request);
    const productId = parseInt(params.id);

    if (isNaN(productId)) {
      throw new Error("Invalid Product ID");
    }
    const pricing = await prisma.pricing.findMany();
    const hardwareTypes = await prisma.hardwareTypes.findMany();
    const hardwareBrands = await prisma.hardwareBrands.findMany();
    const hardwareProducts = await prisma.hardwareProducts.findMany();

    const doorStyles = await prisma.doorStyle.findMany({
      orderBy: { name: "asc" },
      include: { colors: true, finishes: true },
    });

    const categories = await prisma.category.findMany({
      include: { subCategories: true },
      orderBy: { title: "asc" }
    });

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        doorStyles: true,
        room: true,
        category: true,
        sub_category: true,
      }
    });

    if (!product) {
      throw new Error("Product not found");
    }

    // SAFEGUARD: Convert Decimals/Nulls
    const safeProduct = {
      ...product,
      price: product.price ? Number(product.price) : 0,
      carcass_charge: product.carcass_charge ? Number(product.carcass_charge) : 0,
      complete_assembly_charge: product.complete_assembly_charge ? Number(product.complete_assembly_charge) : 0,
    };

    const safeDoorStyles = doorStyles.map(ds => ({
      ...ds,
      price: ds.price ? Number(ds.price) : 0
    }));

    return json({
      status: "success",
      data: { product: safeProduct, doorStyles: safeDoorStyles, categories, pricing, hardwareProducts, hardwareTypes, hardwareBrands }
    });
  } catch (error) {
    console.error("Loader Error:", error);
    return json({
      status: "error",
      error: error.message,
    });
  }
};

// --- ACTION (Save to DB) ---
export const action = async ({ request, params }) => {
  try {
    await authenticate.admin(request);
    const productId = parseInt(params.id);

    // --- DELETE LOGIC ---
    if (request.method === "DELETE") {
      await prisma.product.delete({
        where: { id: productId }
      });
      return redirect("/app/cabinets");
    }

    // --- UPDATE LOGIC ---
    const formData = await request.formData();
    const rawData = formData.get("data");

    if (!rawData) return json({ status: "error", error: "Invalid form data." });

    const data = JSON.parse(rawData);
    const dimensionJson = data.dimension || {};
    const doorStyleConnections = (data.doorConfigurations || []).map((door) => ({
      doorStyle: { connect: { id: parseInt(door.id) } },
      image: door.hasCustomImage ? "pending_upload" : null,
    }));

    await prisma.product.update({
      where: { id: productId },
      data: {
        title: data.name,
        description: data.description,
        price: parseFloat(data.basePrice),
        status: data.status === "1" ? "Active" : "Draft",
        cabinetType: data.cabinetStyle,
        door_quantity: parseInt(data.door_quantity),
        drawer_quantity: parseInt(data.drawer_quantity),
        cabinet_quantity: parseInt(data.cabinet_quantity),
        dimension: dimensionJson,
        is_featured: Boolean(data.is_featured),
        assembly: data.assemblyAvailable,
        carcass_charge: parseFloat(data.priceCarcass) || 0,
        complete_assembly_charge: parseFloat(data.priceComplete) || 0,
        room: data.room ? { connect: { id: parseInt(data.room) } } : { disconnect: true },
        category: data.category ? { connect: { id: parseInt(data.category) } } : { disconnect: true },
        sub_category: data.subcategory ? { connect: { id: parseInt(data.subcategory) } } : { disconnect: true },
        doorStyles: {
          deleteMany: {},
          create: doorStyleConnections,
        },
      },
    });

    return json({
      status: "success",
      data: "Product Updated Successfully",
    });

  } catch (error) {
    console.error("Update/Delete Cabinet Error:", error);
    return json({
      status: "error",
      error: error.message || "An unexpected error occurred.",
    });
  }
};

// --- MAIN COMPONENT ---
export default function EditCabinet() {
  const shopify = useAppBridge();
  const loaderResponse = useLoaderData();
  const actionData = useActionData();
  const submit = useSubmit();
  const navigate = useNavigate();
  const syncFetcher = useFetcher(); // Initializing Fetcher

  const [loading, setLoading] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [dbData, setDbData] = useState({ categories: [], doorStyles: [] });

  const [deleteModalActive, setDeleteModalActive] = useState(false);
  const [pageError, setPageError] = useState(null);
  const [bannerError, setBannerError] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});
  const errors = validationErrors;
  const [doorSelections, setDoorSelections] = useState({});

  const [formState, setFormState] = useState({
    name: "",
    description: "",
    basePrice: "",
    door_quantity: 0,
    drawer_quantity: 0,
    cabinet_quantity: 0,
    status: "1",
    is_featured: false,
    room: "",
    category: "",
    subcategory: "",
    cabinetStyle: "Standard",
    assemblyAvailable: false,
    priceCarcass: "",
    priceComplete: "",
  });

  // --- SYNC HANDLER ---
  const handleShopifySync = useCallback(() => {
    if (!loaderResponse?.data?.product?.id) {
       shopify.toast.show("Save the product first", { isError: true });
       return;
    }
    // Submit to the API route created in File 1
    syncFetcher.submit(
      { productId: loaderResponse.data.product.id },
      { method: "POST", action: "/api/sync-product" } 
    );
  }, [loaderResponse, syncFetcher, shopify]);

  const isSyncing = syncFetcher.state !== "idle";

  // --- SYNC NOTIFICATIONS ---
  useEffect(() => {
    if (syncFetcher.state === "idle" && syncFetcher.data) {
      if (syncFetcher.data.status === "success") {
        shopify.toast.show("Synced to Shopify successfully!");
      } else if (syncFetcher.data.status === "error") {
        const msg = syncFetcher.data.errors 
          ? syncFetcher.data.errors.map(e => e.message).join(", ") 
          : syncFetcher.data.message;
        shopify.toast.show("Sync failed", { isError: true });
        setBannerError(`Shopify Sync Error: ${msg}`);
      }
    }
  }, [syncFetcher.state, syncFetcher.data, shopify]);


  // --- DATA INITIALIZATION ---
  useEffect(() => {
    if (!loaderResponse) return;

    if (loaderResponse.status === "success" && !dataLoaded) {
      try {
        const { product, categories, doorStyles } = loaderResponse.data;
        setDbData({ categories, doorStyles });

        // Flatten Dimensions
        const flattenedDimensions = {};
        const dimJson = product.dimension || {};
        if (typeof dimJson === 'object' && dimJson !== null) {
          Object.keys(dimJson).forEach(key => {
            if (dimJson[key]) {
              flattenedDimensions[`${key}_min`] = String(dimJson[key].min ?? "");
              flattenedDimensions[`${key}_default`] = String(dimJson[key].default ?? "");
              flattenedDimensions[`${key}_max`] = String(dimJson[key].max ?? "");
            }
          });
        }

        // Map Door Styles
        const initialDoorSelections = {};
        if (product.doorStyles && Array.isArray(product.doorStyles)) {
          product.doorStyles.forEach(ds => {
            const dsId = ds.doorStyleId || ds.id;
            if (dsId) {
              initialDoorSelections[dsId] = { selected: true, file: null, preview: null };
            }
          });
        }
        setDoorSelections(initialDoorSelections);

        // Set Form State
        setFormState(prev => ({
          ...prev,
          name: product.title || "",
          description: product.description || "",
          basePrice: String(product.price || ""),
          door_quantity: product.door_quantity,
          drawer_quantity: product.drawer_quantity,
          cabinet_quantity: product.cabinet_quantity,
          status: product.status === "Active" ? "1" : "0",
          is_featured: !!product.is_featured,
          room: product.room?.id ? String(product.room.id) : "",
          category: product.category?.id ? String(product.category.id) : "",
          subcategory: product.sub_category?.id ? String(product.sub_category.id) : "",
          cabinetStyle: product.cabinetType || "Standard",
          assemblyAvailable: !!product.assembly,
          priceCarcass: product.carcass_charge ? String(product.carcass_charge) : "",
          priceComplete: product.complete_assembly_charge ? String(product.complete_assembly_charge) : "",
          ...flattenedDimensions
        }));

        setDataLoaded(true);
        setPageError(null);

      } catch (e) {
        console.error("Error processing loader data:", e);
        setPageError("Error processing product data: " + e.message);
      }
    } else if (loaderResponse.status === "error") {
      setPageError(loaderResponse.error);
    }
  }, [loaderResponse, dataLoaded]);

  // --- COMPUTED DATA ---
  const categoriesData = useMemo(() => dbData?.categories || [], [dbData]);
  const doorStylesData = useMemo(() => dbData?.doorStyles || [], [dbData]);

  const activeDimensions = useMemo(() => {
    return STYLE_DIMENSIONS[formState.cabinetStyle] || [];
  }, [formState.cabinetStyle]);

  const roomOptions = useMemo(() => {
    const opts = categoriesData.map(c => ({ label: c.title, value: String(c.id) }));
    return [{ label: "Select Room", value: "" }, ...opts];
  }, [categoriesData]);

  const categoryOptions = useMemo(() => {
    if (!formState.room) return [{ label: "Select Room First", value: "", disabled: true }];
    const selectedRoom = categoriesData.find(c => String(c.id) === formState.room);
    if (!selectedRoom || !selectedRoom.subCategories) return [{ label: "No Categories Found", value: "", disabled: true }];

    const cats = selectedRoom.subCategories
      .filter(item => item.parent_id === null)
      .map(item => ({ label: item.title, value: String(item.id) }));

    return [{ label: "Select Category", value: "" }, ...cats];
  }, [formState.room, categoriesData]);

  const subCategoryOptions = useMemo(() => {
    if (!formState.room || !formState.category) return [{ label: "Select Category First", value: "", disabled: true }];
    const selectedRoom = categoriesData.find(c => String(c.id) === formState.room);
    if (!selectedRoom) return [{ label: "Error loading data", value: "", disabled: true }];

    const subCats = selectedRoom.subCategories
      .filter(item => String(item.parent_id) === formState.category)
      .map(item => ({ label: item.title, value: String(item.id) }));

    return [{ label: "Select Subcategory", value: "" }, ...subCats];
  }, [formState.room, formState.category, categoriesData]);

  // --- HANDLERS ---
  const handleChange = useCallback((value, id) => {
    setFormState((prev) => {
      const changes = { [id]: value };
      if (id === "room") { changes.category = ""; changes.subcategory = ""; }
      if (id === "category") { changes.subcategory = ""; }
      return { ...prev, ...changes };
    });
    if (validationErrors[id]) {
      setValidationErrors(prev => ({ ...prev, [id]: undefined }));
    }
  }, [validationErrors]);

  const handleToggle = useCallback((id) => {
    setDoorSelections((prev) => {
      const current = prev[id] || { selected: false, file: null, preview: null };
      return { ...prev, [id]: { ...current, selected: !current.selected } };
    });
  }, []);

  const handleDrop = useCallback((id, _droppedFiles, acceptedFiles) => {
    const file = acceptedFiles[0];
    if (file) {
      setDoorSelections((prev) => ({
        ...prev,
        [id]: { ...prev[id], file: file, preview: window.URL.createObjectURL(file) }
      }));
    }
  }, []);

  const handleRemove = useCallback((id) => {
    setDoorSelections((prev) => ({
      ...prev,
      [id]: { ...prev[id], file: null, preview: null }
    }));
  }, []);

  // --- DELETE LOGIC ---
  const toggleDeleteModal = useCallback(() => {
    setDeleteModalActive((active) => !active);
  }, []);

  const handleDeleteConfirm = useCallback(() => {
    setLoading(true);
    toggleDeleteModal();
    submit(null, { method: "DELETE" });
  }, [submit, toggleDeleteModal]);

  // --- VALIDATION ---
  const validateForm = () => {
    const newErrors = {};
    let isValid = true;

    if (!formState.name.trim()) { newErrors.name = "Required"; isValid = false; }
    if (!formState.basePrice) { newErrors.basePrice = "Required"; isValid = false; }
    if (!formState.room) { newErrors.room = "Required"; isValid = false; }
    if (!formState.category) { newErrors.category = "Required"; isValid = false; }

    activeDimensions.forEach((dim) => {
      const min = parseFloat(formState[`${dim.id}_min`]);
      const def = parseFloat(formState[`${dim.id}_default`]);
      const max = parseFloat(formState[`${dim.id}_max`]);

      if (isNaN(min)) { newErrors[`${dim.id}_min`] = "Req"; isValid = false; }
      if (isNaN(def)) { newErrors[`${dim.id}_default`] = "Req"; isValid = false; }
      if (isNaN(max)) { newErrors[`${dim.id}_max`] = "Req"; isValid = false; }

      if (min > def) { newErrors[`${dim.id}_min`] = `> Def`; isValid = false; }
      if (def > max) { newErrors[`${dim.id}_default`] = `> Max`; isValid = false; }
    });

    if (formState.assemblyAvailable) {
      if (!formState.priceCarcass) { newErrors.priceCarcass = "Req"; isValid = false; }
      if (!formState.priceComplete) { newErrors.priceComplete = "Req"; isValid = false; }
    }

    setValidationErrors(newErrors);
    return isValid;
  };

  // --- SUBMIT ---
  useEffect(() => {
    if (actionData) {
      setLoading(false);
      if (actionData.status === "success") {
        shopify.toast.show("Product saved successfully");
        setBannerError(null);
      } else {
        shopify.toast.show("Action failed", { isError: true });
        setBannerError(actionData.error);
      }
    }
  }, [actionData, shopify]);

  const handleSubmit = useCallback(() => {
    if (validateForm()) {
      setLoading(true);
      setBannerError(null);

      const selectedStyles = Object.keys(doorSelections)
        .filter(key => doorSelections[key].selected)
        .map(key => ({
          id: key,
          hasCustomImage: !!doorSelections[key].file,
        }));

      const dimensionPayload = {};
      activeDimensions.forEach(dim => {
        dimensionPayload[dim.id] = {
          min: parseFloat(formState[`${dim.id}_min`]) || 0,
          default: parseFloat(formState[`${dim.id}_default`]) || 0,
          max: parseFloat(formState[`${dim.id}_max`]) || 0
        };
      });

      const payload = {
        ...formState,
        doorConfigurations: selectedStyles,
        dimension: dimensionPayload
      };

      submit({ data: JSON.stringify(payload) }, { method: "POST" });
    } else {
      shopify.toast.show("Please check for errors", { isError: true });
    }
  }, [formState, doorSelections, submit, shopify, activeDimensions]);

  // --- RENDER ---
  if (!dataLoaded && !pageError) {
    return (
      <Page fullWidth>
        <Layout>
          <Layout.Section>
            <Card><Box padding="400" align="center"><Spinner size="large" /></Box></Card>
          </Layout.Section>
        </Layout>
      </Page>
    );
  }

  if (pageError) {
    return (
      <Page backAction={{ url: "/app/cabinets" }} title="Error" fullWidth>
        <Layout>
          <Layout.Section>
            <Card roundedAbove="lg">
              <Banner tone="critical" title="Page failed to load">
                <p>{pageError}</p>
              </Banner>
            </Card>
          </Layout.Section>
        </Layout>
      </Page>
    );
  }

  return (
    <Page
      backAction={{ url: "/app/cabinets" }}
      fullWidth
      primaryAction={{
        content: loaderResponse?.data?.product?.shopify_product_id
          ? "Update Shopify Product"
          : "Create Shopify Product",
        icon: loaderResponse?.data?.product?.shopify_product_id
          ? RefreshIcon
          : PlusIcon,
        onAction: handleShopifySync,
        loading: isSyncing,
        disabled: loading || !loaderResponse?.data?.product?.id 
      }}
      title={`Edit ${formState.name || "Product"}`}
      compactTitle
      secondaryActions={[
        {
          icon: SaveIcon,
          content: "Update Product",
          onAction: handleSubmit,
          loading: loading
        },
        {
          icon: DeleteIcon,
          content: "Delete Product",
          destructive: true,
          onAction: toggleDeleteModal,
          loading: loading
        }
      ]}
    >
      <BlockStack gap="500">
        {bannerError && (
          <Layout.Section>
            <Banner tone="critical" title="Error"><p>{bannerError}</p></Banner>
          </Layout.Section>
        )}

        <Layout>
          {/* 1. Basic Info */}
          <Layout.Section variant="oneHalf">
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingMd">Basic Information</Text>
                <FormLayout>
                  <TextField
                    label="Name"
                    value={formState.name}
                    onChange={(val) => handleChange(val, "name")}
                    autoComplete="name"
                    error={errors.name}
                  />
                  <TextField
                    label="Description"
                    value={formState.description}
                    onChange={(val) => handleChange(val, "description")}
                    multiline={4}
                    autoComplete="off"
                  />
                  <TextField
                    label="Base Price"
                    value={formState.basePrice}
                    onChange={(val) => handleChange(val, "basePrice")}
                    type="number"
                    prefix="$"
                    autoComplete="off"
                    error={errors.basePrice}
                  />
                  <FormLayout.Group>
                    <TextField
                      label="Door Quantity"
                      value={formState.door_quantity}
                      onChange={(val) => handleChange(val, "door_quantity")}
                      type="number"
                      autoComplete="off"
                      requiredIndicator
                      error={errors.door_quantity}
                    />
                    <TextField
                      label="Drawer Quantity"
                      value={formState.drawer_quantity}
                      onChange={(val) => handleChange(val, "drawer_quantity")}
                      type="number"
                      autoComplete="off"
                      requiredIndicator
                      error={errors.drawer_quantity}
                    />
                    <TextField
                      label="Cabinet Quantity"
                      value={formState.cabinet_quantity}
                      onChange={(val) => handleChange(val, "cabinet_quantity")}
                      type="number"
                      autoComplete="off"
                      requiredIndicator
                      error={errors.cabinet_quantity}
                    />
                  </FormLayout.Group>
                </FormLayout>
              </BlockStack>
            </Card>
          </Layout.Section>

          {/* 2. Organization */}
          <Layout.Section variant="oneThird">
            <BlockStack gap="500">
              <Card>
                <InlineGrid columns={2} gap="500">
                  <Select
                    label="Status"
                    options={[{ label: "Active", value: "1" }, { label: "Draft", value: "0" }]}
                    value={formState.status}
                    onChange={(val) => handleChange(val, "status")}
                  />
                  <div style={{ marginTop: '30px' }}>
                    <Checkbox
                      label="Featured"
                      checked={formState.is_featured}
                      onChange={(val) => handleChange(val, "is_featured")}
                    />
                  </div>
                </InlineGrid>
              </Card>

              <Card>
                <BlockStack gap="400">
                  <Text as="h2" variant="headingMd">Categories</Text>
                  <FormLayout>
                    <Select
                      label="Room"
                      options={roomOptions}
                      onChange={(val) => handleChange(val, "room")}
                      value={formState.room}
                      error={errors.room}
                    />
                    <FormLayout.Group condensed>
                      <Select
                        label="Category"
                        options={categoryOptions}
                        onChange={(val) => handleChange(val, "category")}
                        value={formState.category}
                        error={errors.category}
                        disabled={!formState.room}
                      />
                      <Select
                        label="Sub Category"
                        options={subCategoryOptions}
                        onChange={(val) => handleChange(val, "subcategory")}
                        value={formState.subcategory}
                        disabled={!formState.category || subCategoryOptions.length <= 1}
                      />
                    </FormLayout.Group>
                  </FormLayout>
                </BlockStack>
              </Card>
            </BlockStack>
          </Layout.Section>

          {/* 3. Dimensions */}
          <Layout.Section variant="fullWidth">
            <Card>
              <BlockStack gap="400">
                <InlineStack align="space-between">
                  <Text as="h2" variant="headingMd">Configuration & Dimensions</Text>
                  <Badge tone={formState.cabinetStyle === "Standard" ? "info" : "warning"}>
                    {formState.cabinetStyle} Style
                  </Badge>
                </InlineStack>

                <div style={{ maxWidth: '300px' }}>
                  <Select
                    disabled
                    label="Cabinet Style"
                    options={CABINET_STYLES}
                    value={formState.cabinetStyle}
                    onChange={(val) => handleChange(val, "cabinetStyle")}
                  />
                </div>
                <Divider />

                <BlockStack gap="400">
                  {activeDimensions.map((dim) => (
                    <Box key={dim.id}>
                      <BlockStack gap="200">
                        <Text fontWeight="bold">{dim.label} (mm)</Text>
                        <InlineGrid columns={{ xs: 1, sm: 3 }} gap="300">
                          <TextField
                            label="Min" type="number" autoComplete="off"
                            value={formState[`${dim.id}_min`]}
                            onChange={(val) => handleChange(val, `${dim.id}_min`)}
                            error={errors[`${dim.id}_min`]}
                          />
                          <TextField
                            label="Default" type="number" autoComplete="off"
                            value={formState[`${dim.id}_default`]}
                            onChange={(val) => handleChange(val, `${dim.id}_default`)}
                            error={errors[`${dim.id}_default`]}
                          />
                          <TextField
                            label="Max" type="number" autoComplete="off"
                            value={formState[`${dim.id}_max`]}
                            onChange={(val) => handleChange(val, `${dim.id}_max`)}
                            error={errors[`${dim.id}_max`]}
                          />
                        </InlineGrid>
                      </BlockStack>
                    </Box>
                  ))}
                </BlockStack>
              </BlockStack>
            </Card>
          </Layout.Section>

          {/* 4. Door Styles */}
          <Layout.Section variant="fullWidth">
            <Card>
              <BlockStack gap="500">
                <Text as="h2" variant="headingMd">Door Style Configuration</Text>

                {(!doorStylesData || doorStylesData.length === 0) ? (
                  <Banner tone="warning"><p>No door styles found.</p></Banner>
                ) : (
                  <BlockStack gap="400">
                    {doorStylesData.map((style) => {
                      const isSelected = doorSelections[style.id]?.selected || false;
                      const currentFile = doorSelections[style.id]?.file;
                      const previewUrl = doorSelections[style.id]?.preview;
                      const activeImage = previewUrl || style.image || NoteIcon;

                      return (
                        <Box
                          key={style.id}
                          padding="400"
                          background={isSelected ? "bg-surface-secondary" : "bg-surface"}
                          borderColor={isSelected ? "border-interactive-active" : "border"}
                          borderWidth={isSelected ? "050" : "025"}
                          borderRadius="300"
                        >
                          <BlockStack gap="400">
                            <InlineGrid columns={["auto", "1fr", "auto"]} gap="400" alignItems="start">
                              <Checkbox
                                labelHidden
                                label="Select Door Style"
                                checked={isSelected}
                                onChange={() => handleToggle(style.id)}
                              />
                              <BlockStack gap="100">
                                <Text variant="headingSm" as="h3">{style.name} ({style.thickness}mm)</Text>
                                <Text as="span" tone="subdued" variant="bodySm">
                                  {style.description}
                                </Text>
                              </BlockStack>
                              <Text fontWeight="bold">${style.price}</Text>
                            </InlineGrid>

                            {isSelected && (
                              <>
                                <Divider />
                                <InlineGrid columns={{ xs: 1, md: 3 }} gap="400">
                                   <BlockStack gap="300">
                                      <Box paddingBlockStart="100">
                                        <Text variant="bodyXs" tone="subdued" marginBlockEnd="100">Available Colors</Text>
                                        <div style={{ marginTop: '1%' }}>
                                          <InlineStack gap="200" wrap>
                                            {style.colors && style.colors.length > 0 ? (
                                              style.colors.map((color) => (
                                                <Tooltip
                                                  key={color.id}
                                                  content={`${color.name} ${color.surcharge > 0 ? `(+$${color.surcharge})` : ''}`}
                                                >
                                                  <div
                                                    style={{
                                                      width: '24px',
                                                      height: '24px',
                                                      borderRadius: '50%',
                                                      backgroundColor: color.hexcode,
                                                      border: '1px solid #e1e3e5',
                                                      boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
                                                    }}
                                                  />
                                                </Tooltip>
                                              ))
                                            ) : (
                                              <Text variant="bodySm" tone="subdued">No specific colors linked.</Text>
                                            )}
                                          </InlineStack>
                                        </div>
                                      </Box>
                                    </BlockStack>
                                    <BlockStack gap="200">
                                      <Text variant="bodySm" tone="subdued">Available Door Finishes</Text>
                                      <InlineStack gap="150" wrap>
                                        {style.finishes?.map((finish) => (
                                          <Tooltip key={finish.id}  content={`${finish.name} ${finish.price > 0 ? `(+$${finish.price})` : ''}`}>
                                            <Badge tone={finish.status===true ? 'success-strong':'critical-strong'}>
                                              {finish.name} 
                                            </Badge>
                                          </Tooltip>
                                        ))}
                                        {style.finishes.length===0 && <Text variant="bodySm" tone="subdued">No specific Door Finishes linked.</Text>}
                                      </InlineStack>
                                    </BlockStack>

                                    <BlockStack gap="300">
                                      <Text variant="headingXs" as="h4" tone="subdued">Preview</Text>
                                      <div style={{ display: "flex", gap: "16px" }}>
                                        <Box borderWidth="025" borderColor="border" borderRadius="200" minWidth="60px">
                                          <Thumbnail size="medium" source={activeImage} alt={style.name} />
                                        </Box>
                                        <div style={{ flex: 1 }}>
                                          {currentFile ? (
                                            <BlockStack gap="200">
                                              <Text variant="bodyXs">{currentFile.name}</Text>
                                              <Button icon={XCircleIcon} tone="critical" variant="plain" onClick={() => handleRemove(style.id)} size="slim">Remove</Button>
                                            </BlockStack>
                                          ) : (
                                            <div style={{ width: 40, height: 40 }}>
                                              <DropZone allowMultiple={false} onDrop={(_f, accepted) => handleDrop(style.id, _f, accepted)} accept="image/*" type="image">
                                                <DropZone.FileUpload />
                                              </DropZone>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    </BlockStack>
                                </InlineGrid>
                              </>
                            )}
                          </BlockStack>
                        </Box>
                      );
                    })}
                  </BlockStack>
                )}
              </BlockStack>
            </Card>
          </Layout.Section>

          {/* 5. Assembly */}
          <Layout.Section variant="fullWidth">
            <Card>
              <BlockStack gap="100">
                <Text as="h2" variant="headingMd">Assembly Options</Text>
                <Box paddingBlockStart="200" paddingBlockEnd="400">
                  <Checkbox
                    label="Assembly available"
                    checked={formState.assemblyAvailable}
                    onChange={(val) => handleChange(val, "assemblyAvailable")}
                  />
                </Box>
              </BlockStack>
              {formState.assemblyAvailable && (
                <InlineGrid columns={2} gap="400">
                  <TextField
                    type="number" label="Carcass Only ($)" prefix="AUD"
                    value={formState.priceCarcass}
                    onChange={(val) => handleChange(val, "priceCarcass")}
                    error={errors.priceCarcass}
                    autoComplete="off"
                  />
                  <TextField
                    type="number" label="Complete Assembly ($)" prefix="AUD"
                    value={formState.priceComplete}
                    onChange={(val) => handleChange(val, "priceComplete")}
                    error={errors.priceComplete}
                    autoComplete="off"
                  />
                </InlineGrid>
              )}
            </Card>
          </Layout.Section>

          {/* Actions */}
          <Layout.Section>
            <Box >
              <Button variant="primary" icon={SaveIcon} onClick={handleSubmit} loading={loading}>
                Update Product
              </Button>
            </Box>
          </Layout.Section>

          {loaderResponse?.data?.product?.id && (
             <Layout.Section>
               <ProductOptionManager productId={loaderResponse.data.product.id} />
             </Layout.Section>
          )}
          
          {formState.cabinetStyle && (
            <Layout.Section>
              <ProductPricing productId={loaderResponse.data.product.id} pricing={loaderResponse.data.pricing} cabinetStyle={formState.cabinetStyle} />
            </Layout.Section>
          )}
          
          <Layout.Section>
            <div style={{ marginBottom: '2%' }}>
              <ProductHardware productId={loaderResponse.data.product.id} hardwareTypes={loaderResponse.data.hardwareTypes} hardwareProducts={loaderResponse.data.hardwareProducts} hardwareBrands={loaderResponse.data.hardwareBrands} />
            </div>
          </Layout.Section>
        </Layout>
      </BlockStack>

      {/* Delete Confirmation Modal */}
      <Modal
        open={deleteModalActive}
        onClose={toggleDeleteModal}
        title="Delete product"
        primaryAction={{
          content: 'Delete',
          onAction: handleDeleteConfirm,
          destructive: true,
          loading: loading
        }}
        secondaryAction={{
          content: 'Cancel',
          onAction: toggleDeleteModal,
        }}
      >
        <Modal.Section>
          <p>
            Are you sure you want to delete <strong>{formState.name}</strong>? This action cannot be undone.
          </p>
        </Modal.Section>
      </Modal>

    </Page>
  );
}