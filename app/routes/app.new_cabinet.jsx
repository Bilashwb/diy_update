import { useEffect, useState, useCallback, useMemo } from "react";
import { useActionData, useLoaderData, useSubmit, useNavigate } from "@remix-run/react";
import { json } from "@remix-run/node";
import {
  Page,
  Layout,
  Card,
  Button,
  BlockStack,
  InlineError,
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
  Icon
} from "@shopify/polaris";
import { SendIcon, XCircleIcon, NoteIcon } from "@shopify/polaris-icons";
import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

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

const INITIAL_DIMENSION_VALUES = {};
['width', 'height', 'depth', 'leftWidth', 'rightWidth', 'leftDepth', 'rightDepth'].forEach(key => {
  INITIAL_DIMENSION_VALUES[`${key}_min`] = "100";
  INITIAL_DIMENSION_VALUES[`${key}_default`] = "600";
  INITIAL_DIMENSION_VALUES[`${key}_max`] = "1200";
});

// --- LOADER ---
export const loader = async ({ request }) => {
  try {
    await authenticate.admin(request);

    const doorStyles = await prisma.doorStyle.findMany({
      orderBy: { name: "asc" },
      include: { colors: true, finishes: true },
    });

    const pricing = await prisma.pricing.findMany();

    const hardwares = await prisma.hardwareProducts.findMany({
      include: { brand: true, hardware_type: true },
    });

    const categories = await prisma.category.findMany({
      include: { subCategories: true },
      orderBy: { title: "asc" }
    });

    return json({
      status: "success",
      data: { doorStyles, categories, hardwares, pricing }
    });
  } catch (error) {
    return json({
      status: "error",
      error: error.toString(),
    });
  }
};

// --- ACTION ---
export const action = async ({ request }) => {
  try {
    await authenticate.admin(request);
    const formData = await request.formData();
    const rawData = formData.get("data");

    if (!rawData) {
      return json({ status: "error", error: "Invalid form data received." });
    }

    const data = JSON.parse(rawData);

    // 1. Dimensions are now pre-formatted by the client into a JSON object
    // We default to empty object if missing to prevent crash
    const dimensionJson = data.dimension || {};

    // 2. Prepare Door Style connections
    const doorStyleConnections = (data.doorConfigurations || []).map((door) => ({
      doorStyle: { connect: { id: parseInt(door.id) } },
      image: door.hasCustomImage ? "pending_upload" : null, // Logic for image upload handling would go here
    }));

    let deafulFormulas = [
      {
        cabinetType: "Standard",
        formulas: [
          {
            title: "Backs",
            quantity: 1,
            formula: "(((height/1000*width/1000)*quantity)*mat_rate_per_sqm)"
          },
          {
            title: "Bottoms",
            quantity: 1,
            formula: "(((depth/1000*width/1000)*quantity)*mat_rate_per_sqm)",
          },
          {
            title: "Door",
            quantity: 1,
            formula: "(((height/1000*width/1000)*quantity)*door_cost+color_cost+finish_cost)",
            is_door: true,
          },
          {
            title: "Sides",
            quantity: 2,
            formula: "(((height/1000*depth/1000)*quantity)*mat_rate_per_sqm)",
          }],

      },
      {
        cabinetType: "Corner",
        formulas: [
          {
            title: "Bottom",
            quantity: 1,
            formula: "(((right_depth/1000*left_depth/1000)*quantity)*mat_rate_per_sqm)",
          },
          {
            title: "Door 1",
            quantity: 1,
            formula: "(((right_width/1000-left_width/1000)*quantity)*door_cost+color_cost+finish_cost)",
            is_door: true,
          },
          {
            title: "Door 2",
            quantity: 1,
            formula: "(((left_width/1000- right_width/1000)*quantity)*door_cost+color_cost+finish_cost)",
            is_door: true,
          },
          {
            title: "Left Back",
            quantity: 1,
            formula: "(((left_width/1000*height/1000)*quantity)*mat_rate_per_sqm)",
          },
          {
            title: "Right Back",
            quantity: 1,
            formula: "(((right_width/1000*height/1000)*quantity)*mat_rate_per_sqm)",
          },
          {
            title: "Right Side",
            quantity: 1,
            formula: "(((right_depth/1000*height/1000)*quantity)*mat_rate_per_sqm)",
          }
        ],

      }
    ]
    // 3. Create Product in DB
    const newProduct = await prisma.product.create({
      data: {
        // Basic Info
        title: data.name,
        description: data.description,
        price: parseFloat(data.basePrice),
        door_quantity: parseInt(data.door_quantity || 0),
        drawer_quantity: parseInt(data.drawer_quantity || 0),
        cabinet_quantity: parseInt(data.cabinet_quantity || 0),

        status: data.status === "1" ? "Active" : "Draft",
        cabinetType: data.cabinetStyle,

        // Dimensions (Stored directly as JSON)
        dimension: dimensionJson,
        is_featured: data.is_featured,

        // Assembly
        assembly: data.assemblyAvailable,
        carcass_charge: parseFloat(data.priceCarcass) || 0,
        complete_assembly_charge: parseFloat(data.priceComplete) || 0,

        // Relationships (Connect only if ID is present)
        room: data.room ? { connect: { id: parseInt(data.room) } } : undefined,
        category: data.category ? { connect: { id: parseInt(data.category) } } : undefined,
        sub_category: data.subcategory ? { connect: { id: parseInt(data.subcategory) } } : undefined,

        // Pivot Table
        doorStyles: {
          create: doorStyleConnections,
        },
        components: {
          create: data.cabinetStyle == "Standard" ? deafulFormulas[0].formulas : deafulFormulas[1].formulas,
        },

      },
    });


    return json({
      status: "success",
      data: "Product Created Successfully",
      productId: newProduct.id,
    });

  } catch (error) {
    console.error("Create Cabinet Error:", error);
    return json({
      status: "error",
      error: error.message || "An unexpected error occurred while saving.",
    });
  }
};

// --- MAIN COMPONENT ---
export default function CreateCabinet() {
  const shopify = useAppBridge();
  const loaderResponse = useLoaderData();
  const actionData = useActionData();
  const submit = useSubmit();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [dbData, setDbData] = useState({ categories: [], doorStyles: [] });

  // Errors
  const [pageError, setPageError] = useState(null);
  const [bannerError, setBannerError] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});

  // Alias validationErrors to 'errors' for easier usage in JSX
  const errors = validationErrors;

  const [doorSelections, setDoorSelections] = useState({});

  const [formState, setFormState] = useState({
    name: "",
    description: "",
    basePrice: "",
    door_quantity: 1,
    drawer_quantity: 1,
    cabinet_quantity: 1,
    status: "1",
    is_featured: false,
    room: "",
    category: "",
    subcategory: "",
    cabinetStyle: "Standard",
    ...INITIAL_DIMENSION_VALUES,
    assemblyAvailable: false,
    priceCarcass: "",
    priceComplete: "",
  });

  // --- DATA PROCESSING ---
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
    // Clear specific error when user types
    if (validationErrors[id]) {
      setValidationErrors(prev => ({ ...prev, [id]: undefined }));
    }
  }, [validationErrors]);

  const handleToggle = useCallback((id) => {
    setDoorSelections((prev) => {
      const current = prev[id] || { selected: false, file: null, preview: null };
      return {
        ...prev,
        [id]: { ...current, selected: !current.selected }
      };
    });
  }, []);

  const handleDrop = useCallback((id, _droppedFiles, acceptedFiles) => {
    const file = acceptedFiles[0];
    if (file) {
      setDoorSelections((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          file: file,
          preview: window.URL.createObjectURL(file)
        }
      }));
    }
  }, []);

  const handleRemove = useCallback((id) => {
    setDoorSelections((prev) => ({
      ...prev,
      [id]: { ...prev[id], file: null, preview: null }
    }));
  }, []);

  // --- VALIDATION LOGIC ---
  const validateForm = () => {
    const newErrors = {};
    let isValid = true;

    // 1. Basic Info
    if (!formState.name.trim()) { newErrors.name = "Please enter a product name."; isValid = false; }
    if (!formState.basePrice) { newErrors.basePrice = "Please enter a base price."; isValid = false; }

    // 2. Organization
    if (!formState.room) { newErrors.room = "Please select a room."; isValid = false; }
    if (!formState.category) { newErrors.category = "Please select a category."; isValid = false; }

    // 3. Dimensions
    activeDimensions.forEach((dim) => {
      const minKey = `${dim.id}_min`;
      const defKey = `${dim.id}_default`;
      const maxKey = `${dim.id}_max`;

      const minVal = parseFloat(formState[minKey]);
      const defVal = parseFloat(formState[defKey]);
      const maxVal = parseFloat(formState[maxKey]);

      if (isNaN(minVal)) { newErrors[minKey] = "Required"; isValid = false; }
      if (isNaN(defVal)) { newErrors[defKey] = "Required"; isValid = false; }
      if (isNaN(maxVal)) { newErrors[maxKey] = "Required"; isValid = false; }

      if (!isNaN(minVal) && !isNaN(defVal) && minVal > defVal) {
        newErrors[minKey] = `Min > Default`;
        isValid = false;
      }
      if (!isNaN(defVal) && !isNaN(maxVal) && defVal > maxVal) {
        newErrors[defKey] = `Default > Max`;
        isValid = false;
      }
    });

    // 4. Assembly
    if (formState.assemblyAvailable) {
      if (!formState.priceCarcass) { newErrors.priceCarcass = "Enter carcass price."; isValid = false; }
      if (!formState.priceComplete) { newErrors.priceComplete = "Enter complete price."; isValid = false; }
    }

    setValidationErrors(newErrors);
    return isValid;
  };

  // --- EFFECTS ---
  useEffect(() => {
    setLoading(true);
    if (loaderResponse.status === "success") {
      setDbData(loaderResponse.data);
      setPageError(null);
    } else if (loaderResponse.error) {
      setPageError(loaderResponse.error);
    }
    setLoading(false);
  }, [loaderResponse]);

  useEffect(() => {
    if (actionData) {
      setLoading(false);
      if (actionData.status === "success") {
        shopify.toast.show("Cabinet created successfully");
        setBannerError(null);
        // Navigate or Reset
        navigate(`/app/cabinet/${actionData.productId}`);
      } else {
        shopify.toast.show("Failed to save product", { isError: true });
        setBannerError(actionData.error);
      }
    }
  }, [actionData, shopify, navigate]);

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

      // --- CONSTRUCT DIMENSION JSON ---
      // We process the flat formState keys into a structured JSON object
      // strictly based on the current active cabinetStyle
      const dimensionPayload = {};
      const activeDims = STYLE_DIMENSIONS[formState.cabinetStyle] || [];

      activeDims.forEach(dim => {
        dimensionPayload[dim.id] = {
          min: parseFloat(formState[`${dim.id}_min`]) || 0,
          default: parseFloat(formState[`${dim.id}_default`]) || 0,
          max: parseFloat(formState[`${dim.id}_max`]) || 0
        };
      });

      // Prepare final payload
      const payload = {
        ...formState,
        doorConfigurations: selectedStyles,
        dimension: dimensionPayload // Sending structured JSON
      };
      console.log(payload)
      submit({ data: JSON.stringify(payload) }, { method: "POST" });
    } else {
      shopify.toast.show("Please fix the validation errors", { isError: true });
    }
  }, [formState, doorSelections, submit, shopify, activeDimensions]);

  // --- RENDER ---
  if (loading && !dbData.categories.length) {
    return (
      <Page fullWidth>
        <Layout>
          <Layout.Section>
            <Card>
              <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
                <Spinner size="large" />
              </div>
            </Card>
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
              <InlineError message={pageError} />
            </Card>
          </Layout.Section>
        </Layout>
      </Page>
    );
  }

  return (
    <Page backAction={{ url: "/app/cabinets" }} fullWidth title="Create Cabinet Type">
      <BlockStack gap="500">

        {bannerError && (
          <Layout.Section>
            <Banner tone="critical" title="There was an error saving this product">
              <p>{bannerError}</p>
            </Banner>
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
                    requiredIndicator
                    error={errors.name}
                    placeholder="e.g. Standard Base Cabinet"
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
                    requiredIndicator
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
            <BlockStack gap="800">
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
                      label="Featured Product"
                      checked={formState.is_featured}
                      onChange={(val) => handleChange(val, "is_featured")}
                    />
                  </div>
                </InlineGrid>
              </Card>

              <Card>
                <BlockStack gap="400">
                  <Text as="h2" variant="headingMd">Category & Sub Category</Text>
                  <FormLayout>
                    <Select
                      label="Room"
                      requiredIndicator
                      options={roomOptions}
                      onChange={(val) => handleChange(val, "room")}
                      value={formState.room}
                      error={errors.room}
                    />
                    <FormLayout.Group condensed>
                      <Select
                        label="Category"
                        requiredIndicator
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
                <Text as="h2" variant="headingMd">Cabinet Style & Configuration</Text>
                <div style={{ maxWidth: '300px' }}>
                  <Select
                    label="Cabinet Style"
                    options={CABINET_STYLES}
                    value={formState.cabinetStyle}
                    onChange={(val) => handleChange(val, "cabinetStyle")}
                  />
                </div>
                <Divider />
                <Text as="h3" variant="headingSm" tone="subdued">Dimensions (mm)</Text>

                <BlockStack gap="400">
                  {activeDimensions.map((dim) => (
                    <Box key={dim.id}>
                      <BlockStack gap="200">
                        <Text fontWeight="bold">{dim.label}</Text>
                        <InlineGrid columns={{ xs: 1, sm: 3 }} gap="300">
                          <TextField
                            label="Min" type="number" suffix="mm" autoComplete="off"
                            value={formState[`${dim.id}_min`]}
                            onChange={(val) => handleChange(val, `${dim.id}_min`)}
                            error={errors[`${dim.id}_min`]}
                          />
                          <TextField
                            label="Default" type="number" suffix="mm" autoComplete="off"
                            value={formState[`${dim.id}_default`]}
                            onChange={(val) => handleChange(val, `${dim.id}_default`)}
                            error={errors[`${dim.id}_default`]}
                          />
                          <TextField
                            label="Max" type="number" suffix="mm" autoComplete="off"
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
                <BlockStack gap="200">
                  <Text as="h2" variant="headingMd">
                    Door Style Configuration
                  </Text>
                  <Text as="p" tone="subdued">
                    Select the door styles available for this cabinet. You can optionally upload a
                    custom image to override the default style preview.
                  </Text>
                </BlockStack>

                {(!doorStylesData || doorStylesData.length === 0) ? (
                  <Banner
                    tone="warning"
                    title="No door styles found"
                    action={{ content: "Create Door Style", url: "/app/door_styles" }}
                  >
                    <p>No door styles were found in your database. Please create a style first.</p>
                  </Banner>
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
                            {/* Header Section */}
                            <InlineGrid columns={["auto", "1fr", "auto"]} gap="400" alignItems="start">
                              <Checkbox
                                labelHidden
                                label="Select Door Style"
                                checked={isSelected}
                                onChange={() => handleToggle(style.id)}
                              />

                              <BlockStack gap="100">
                                <InlineStack gap="200" align="start" blockAlign="center">
                                  <Text variant="headingSm" as="h3">{style.name}( {style.thickness}mm)</Text>
                                  {style.status ? (
                                    <Badge tone="success" size="small">Active</Badge>
                                  ) : (
                                    <Badge tone="critical" size="small">Inactive</Badge>
                                  )}
                                </InlineStack>
                                <Text as="span" tone="subdued" variant="bodySm">
                                  {style.description || "No description available."}
                                </Text>
                              </BlockStack>

                              <Text fontWeight="bold" variant="bodyLg">
                                ${style.price.toFixed(2)}
                              </Text>
                            </InlineGrid>

                            {/* Details Section */}
                            {isSelected && (
                              <>
                                <Divider />
                                <InlineGrid columns={{ xs: 1, md: 3 }} gap="400">
                                  {/* Left Column: Technical Specs */}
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
                                  <InlineStack gap="150" wrap>
                                    {style.finishes?.map((finish) => (
                                      <Tooltip key={finish.id} content={`${finish.name} ${finish.price > 0 ? `(+$${finish.price})` : ''}`}>
                                        <Badge tone={finish.status === true ? 'success-strong' : 'critical-strong'}>
                                          {finish.name}
                                        </Badge>
                                      </Tooltip>
                                    ))}

                                    {
                                      style.finishes.length == 0 && <Text variant="bodySm" tone="subdued">No specific Door Finishes linked.</Text>
                                    }
                                  </InlineStack>
                                  {/* Right Column: Image Management */}
                                  <BlockStack gap="300">
                                    <Text variant="headingXs" as="h4" tone="subdued">Preview Image</Text>

                                    <div style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
                                      {/* The Preview */}
                                      <Box
                                        borderWidth="025"
                                        borderColor="border"
                                        borderRadius="200"
                                        overflowX="hidden"
                                        overflowY="hidden"
                                        background="bg-fill-tertiary"
                                        minWidth="80px"
                                      >
                                        <Thumbnail
                                          size="large"
                                          source={activeImage}
                                          alt={style.name}
                                        />
                                      </Box>

                                      {/* The DropZone */}
                                      <div style={{ flex: 1 }}>
                                        {currentFile ? (
                                          <BlockStack gap="200">
                                            <Text variant="bodySm" tone="success" fontWeight="bold">
                                              Custom image uploaded
                                            </Text>
                                            <Text variant="bodyXs" tone="subdued" breakWord>
                                              {currentFile.name}
                                            </Text>
                                            <Button
                                              icon={XCircleIcon}
                                              tone="critical"
                                              variant="plain"
                                              onClick={() => handleRemove(style.id)}
                                              size="slim"
                                            >
                                              Remove Upload Image
                                            </Button>
                                          </BlockStack>
                                        ) : (
                                          <div style={{ width: 40, height: 40 }}>
                                            <DropZone
                                              allowMultiple={false}
                                              onDrop={(_f, accepted) => handleDrop(style.id, _f, accepted)}
                                              accept="image/*"
                                              type="image"
                                            >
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
                    label="Assembly available for this cabinet"
                    checked={formState.assemblyAvailable}
                    onChange={(val) => handleChange(val, "assemblyAvailable")}
                  />
                </Box>
              </BlockStack>

              {formState.assemblyAvailable && (
                <div style={{ marginTop: '1%' }}>
                  <InlineGrid columns={2} gap="400">
                    <TextField
                      type="number"
                      label="Carcass Only Assembly ($)"
                      prefix="AUD"
                      value={formState.priceCarcass}
                      onChange={(val) => handleChange(val, "priceCarcass")}
                      error={errors.priceCarcass}
                      autoComplete="off"
                    />
                    <TextField
                      type="number"
                      label="Complete Assembly ($)"
                      prefix="AUD"
                      value={formState.priceComplete}
                      onChange={(val) => handleChange(val, "priceComplete")}
                      error={errors.priceComplete}
                      autoComplete="off"
                    />
                  </InlineGrid>
                </div>
              )}
            </Card>
          </Layout.Section>

          {/* Actions */}
          <Layout.Section>
            <div style={{ marginBottom: '2%' }}>
              <Box paddingBlockStart="400">
                <InlineStack gap="300" align="end">
                  <Button onClick={() => navigate("/app/cabinets")}>Cancel</Button>
                  <Button
                    variant="primary"
                    icon={SendIcon}
                    onClick={handleSubmit}
                    loading={loading}
                  >
                    Save Product
                  </Button>
                </InlineStack>
              </Box>
            </div>
          </Layout.Section>

        </Layout>
      </BlockStack>
    </Page>
  );
}