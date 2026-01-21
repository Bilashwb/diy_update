import { useState, useCallback, useEffect } from "react";
import { json } from "@remix-run/node";
import { useLoaderData, useSubmit, useActionData, useNavigation } from "@remix-run/react";
import {
  Page, Layout, Card, Tabs, Button, IndexTable, Modal, FormLayout,
  TextField, Select, Text, Badge, InlineStack, Box,
  EmptyState, Frame, Toast, InlineError,
  Checkbox
} from "@shopify/polaris";
import {
  PlusIcon, DeleteIcon, EditIcon
} from "@shopify/polaris-icons";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

// ------------------------------------------------------------------
// 1. LOADER: FETCH DATA & RELATIONS
// ------------------------------------------------------------------
export const loader = async ({ request }) => {
  await authenticate.admin(request);

  // Added hardwareCategory fetch and updated hardwareTypes to include relation
  const [brands, categories, types, products] = await Promise.all([
    prisma.hardwareBrands.findMany({ orderBy: { id: 'desc' } }),
    prisma.hardwareCategory.findMany({ orderBy: { id: 'desc' } }), // NEW
    prisma.hardwareTypes.findMany({
      include: { category: true }, // Include the relation
      orderBy: { id: 'desc' }
    }),
    prisma.hardwareProducts.findMany({
      include: {
        brand: true,
        hardware_type: true
      },
      orderBy: { id: 'desc' }
    }),
  ]);

  return json({ brands, categories, types, products });
};

// ------------------------------------------------------------------
// 2. ACTION: CRUD OPERATIONS WITH SERVER-SIDE VALIDATION
// ------------------------------------------------------------------
export const action = async ({ request }) => {
  await authenticate.admin(request);
  const formData = await request.formData();

  const intent = formData.get("intent"); // "create", "update", "delete"
  const model = formData.get("model");    // "brands", "categories", "types", "products"
  const id = formData.get("id") ? parseInt(formData.get("id")) : null;

  // helper to return structured validation errors
  const bad = (errors) => json({ status: "error", errors, message: "Validation failed" }, { status: 400 });

  try {
    // --- DELETE LOGIC ---
    if (intent === "delete") {
      if (!id) return bad({ _form: "Missing id for deletion" });
      if (model === "brands") await prisma.hardwareBrands.delete({ where: { id } });
      if (model === "categories") await prisma.hardwareCategory.delete({ where: { id } }); // NEW
      if (model === "types") await prisma.hardwareTypes.delete({ where: { id } });
      if (model === "products") await prisma.hardwareProducts.delete({ where: { id } });
      return json({ status: "success", message: "Deleted successfully" });
    }

    // Build payload - common fields
    const payload = {
      name: String(formData.get("name") || "").trim(),
      description: formData.get("description") ? String(formData.get("description")).trim() : null,
      status: String(formData.get("status")) === "true",
    };

    // Server-side validation collector
    const errors = {};

    // Common validations
    if (!payload.name) errors.name = "Name is required";

    // --- BRANDS ---
    if (model === "brands") {
      const url = formData.get("url") ? String(formData.get("url")).trim() : "";
      if (url && !/^https?:\/\//i.test(url)) errors.url = "URL should start with http:// or https://";
      payload.url = url || null;

      if (Object.keys(errors).length) return bad(errors);

      if (intent === "create") await prisma.hardwareBrands.create({ data: payload });
      else await prisma.hardwareBrands.update({ where: { id }, data: payload });

      return json({ status: "success", message: "Brand saved" });
    }

    // --- CATEGORIES (NEW) ---
    if (model === "categories") {
      if (Object.keys(errors).length) return bad(errors);

      if (intent === "create") await prisma.hardwareCategory.create({ data: payload });
      else await prisma.hardwareCategory.update({ where: { id }, data: payload });

      return json({ status: "success", message: "Category saved" });
    }

    // --- TYPES ---
    if (model === "types") {
      // Logic changed: category is now an INT ID, not a string
      const categoryIdRaw = formData.get("categoryId");
      payload.categoryId = categoryIdRaw ? parseInt(categoryIdRaw) : null;

      if (Object.keys(errors).length) return bad(errors);

      if (intent === "create") await prisma.hardwareTypes.create({ data: payload });
      else await prisma.hardwareTypes.update({ where: { id }, data: payload });

      return json({ status: "success", message: "Type saved" });
    }

    // --- PRODUCTS ---
    if (model === "products") {
      const brandIdRaw = formData.get("brandId");
      const htypeIdRaw = formData.get("htypeId");
      const model_number = formData.get("model_number") ? String(formData.get("model_number")).trim() : null;
      const priceRaw = formData.get("price");
      const markupRaw = formData.get("markup");
      const weightRaw = formData.get("weight");

      if (!brandIdRaw) errors.brandId = "Brand selection is required";
      payload.brandId = brandIdRaw ? parseInt(brandIdRaw) : null;
      payload.htypeId = htypeIdRaw ? parseInt(htypeIdRaw) : null;
      payload.model_number = model_number;

      if (priceRaw && isNaN(Number(priceRaw))) errors.price = "Price must be a number";
      if (priceRaw && Number(priceRaw) < 0) errors.price = "Price cannot be negative";
      payload.price = priceRaw ? parseFloat(priceRaw) : null;

      if (markupRaw && isNaN(Number(markupRaw))) errors.markup = "Markup must be a number";
      if (markupRaw && Number(markupRaw) < 0) errors.markup = "Markup cannot be negative";
      payload.markup = markupRaw ? parseFloat(markupRaw) : null;

      if (weightRaw) {
        if (isNaN(Number(weightRaw))) errors.weight = "Weight must be a number";
        if (Number(weightRaw) < 0) errors.weight = "Weight cannot be negative";
      }
      payload.weight = weightRaw ? parseFloat(weightRaw) : 0;

      if (Object.keys(errors).length) return bad(errors);

      if (intent === "create") await prisma.hardwareProducts.create({ data: payload });
      else await prisma.hardwareProducts.update({ where: { id }, data: payload });

      return json({ status: "success", message: "Product saved" });
    }

    return bad({ _form: "Unknown model" });

  } catch (error) {
    console.error("DB Error:", error);
    // Handle Unique constraint violation for Category Name specifically if needed
    if (error.code === 'P2002') {
       return json({ status: "error", message: "A record with this name already exists." }, { status: 400 });
    }
    return json({ status: "error", message: error.message || "An error occurred" }, { status: 500 });
  }
};

// ------------------------------------------------------------------
// 3. UI COMPONENT
// ------------------------------------------------------------------
export default function HardwareSettings() {
  const { brands, categories, types, products } = useLoaderData();
  const actionData = useActionData();
  const submit = useSubmit();
  const nav = useNavigation();

  const [pendingAction, setPendingAction] = useState({ type: null, id: null });
  const isSubmitting = nav.state === "submitting";

  const [selectedTab, setSelectedTab] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ open: false, id: null });
  const [activeItem, setActiveItem] = useState(null);
  const [toast, setToast] = useState({ show: false, content: "", error: false });

  const emptyForm = {
    name: "",
    url: "",
    description: "",
    categoryId: "", // Changed from 'category' string to ID
    brandId: "",
    htypeId: "",
    model_number: "",
    price: "",
    markup: "",
    weight: "",
    status: "true",
  };

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!actionData) return;

    if (actionData.status === "success") {
      setToast({ show: true, content: actionData.message || "Saved", error: false });
      setModalOpen(false);
      setActiveItem(null);
      setForm(emptyForm);
      setErrors({});
    } else if (actionData.status === "error") {
      setToast({ show: true, content: actionData.message || "Error", error: true });
      if (actionData.errors) setErrors(actionData.errors);
    }
    setPendingAction({ type: null, id: null });
  }, [actionData]);

  // Updated Tabs Array
  const tabs = [
    { id: "brands", content: "Hardware Brands" },
    { id: "categories", content: "Hardware Categories" }, // NEW TAB
    { id: "types", content: "Hardware Types" },
    { id: "products", content: "Hardware Products" },
  ];

  const getModelName = () => tabs[selectedTab].id;

  const handleTabChange = useCallback((index) => {
    setSelectedTab(index);
    setActiveItem(null);
    setErrors({});
  }, []);

  const openNew = () => {
    setActiveItem(null);
    setForm(emptyForm);
    setErrors({});
    setModalOpen(true);
  };

  const toggleModal = () => {
    if (modalOpen) {
      setModalOpen(false);
      setActiveItem(null);
      setForm(emptyForm);
      setErrors({});
    } else {
      openNew();
    }
  };

  const handleEdit = (item) => {
    setActiveItem(item);
    setForm({
      name: item.name || "",
      url: item.url || "",
      description: item.description || "",
      categoryId: item.categoryId ? String(item.categoryId) : "", // Mapping ID
      brandId: item.brandId ? String(item.brandId) : "",
      htypeId: item.htypeId ? String(item.htypeId) : "",
      model_number: item.model_number || "",
      price: item.price != null ? String(item.price) : "",
      markup: item.markup != null ? String(item.markup) : "",
      weight: item.weight != null ? String(item.weight) : "",
      status: typeof item.status !== "undefined" ? String(item.status) : "true",
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleDelete = (id) => {
    setDeleteModal({ open: true, id });
  };

  const confirmDelete = () => {
    const id = deleteModal.id;
    if (!id) return;

    const formData = new FormData();
    formData.append("intent", "delete");
    formData.append("model", getModelName());
    formData.append("id", String(id));

    setPendingAction({ type: "delete", id });
    submit(formData, { method: "post" });

    setDeleteModal({ open: false, id: null });
  };

  const cancelDelete = () => {
    setDeleteModal({ open: false, id: null });
  };

  const validate = () => {
    const v = {};
    if (!form.name || !form.name.trim()) v.name = "Name is required";

    if (getModelName() === "brands") {
      if (form.url && !/^https?:\/\//i.test(form.url))
        v.url = "URL should start with http:// or https://";
    }

    if (getModelName() === "products") {
      if (!form.brandId) v.brandId = "Brand is required";
      if (form.price && isNaN(Number(form.price))) v.price = "Price must be a number";
      if (form.price && Number(form.price) < 0) v.price = "Price cannot be negative";
      if (form.markup && isNaN(Number(form.markup))) v.markup = "Markup must be a number";
      if (form.markup && Number(form.markup) < 0) v.markup = "Markup cannot be negative";
      if (form.weight) {
        if (isNaN(Number(form.weight))) v.weight = "Weight must be a number";
        if (Number(form.weight) < 0) v.weight = "Weight cannot be negative";
      }
    }

    setErrors(v);
    return Object.keys(v).length === 0;
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, String(v ?? "")));
    fd.append("intent", activeItem ? "update" : "create");
    fd.append("model", getModelName());
    if (activeItem) fd.append("id", String(activeItem.id));

    setPendingAction({ type: "save", id: activeItem?.id ?? null });
    submit(fd, { method: "post" });
  };

  const updateForm = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  // --- RENDER ROWS ---

  const renderBrandRow = ({ id, name, url, status, description }, index) => (
    <IndexTable.Row id={String(id)} key={id} position={index}>
      <IndexTable.Cell><Text fontWeight="bold">{name}</Text></IndexTable.Cell>
      <IndexTable.Cell>{url || "-"}</IndexTable.Cell>
      <IndexTable.Cell>{description || "-"}</IndexTable.Cell>
      <IndexTable.Cell>
        <Badge tone={status ? "success" : "critical"}>{status ? "Active" : "Inactive"}</Badge>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <InlineStack gap={"100"}>
          <Button variant="plain" icon={EditIcon} onClick={() => handleEdit({ id, name, url, status, description })} size="slim" />
          <Button variant="plain" icon={DeleteIcon} tone="critical" onClick={() => handleDelete(id)} size="slim" loading={pendingAction.type === "delete" && pendingAction.id === id} />
        </InlineStack>
      </IndexTable.Cell>
    </IndexTable.Row>
  );

  // NEW: Category Row
  const renderCategoryRow = ({ id, name, description, status }, index) => (
    <IndexTable.Row id={String(id)} key={id} position={index}>
      <IndexTable.Cell><Text fontWeight="bold">{name}</Text></IndexTable.Cell>
      <IndexTable.Cell>{description || "-"}</IndexTable.Cell>
      <IndexTable.Cell>
        <Badge tone={status ? "success" : "critical"}>{status ? "Active" : "Inactive"}</Badge>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <InlineStack gap={"100"}>
          <Button variant="plain" icon={EditIcon} onClick={() => handleEdit({ id, name, description, status })} size="slim" />
          <Button variant="plain" icon={DeleteIcon} tone="critical" onClick={() => handleDelete(id)} size="slim" loading={pendingAction.type === "delete" && pendingAction.id === id} />
        </InlineStack>
      </IndexTable.Cell>
    </IndexTable.Row>
  );

  const renderTypeRow = ({ id, name, category, categoryId, status, description }, index) => (
    <IndexTable.Row id={String(id)} key={id} position={index}>
      <IndexTable.Cell><Text fontWeight="bold">{name}</Text></IndexTable.Cell>
      <IndexTable.Cell>
        {category ? <Badge tone="info">{category.name}</Badge> : "-"}
      </IndexTable.Cell>
      <IndexTable.Cell>{description || "-"}</IndexTable.Cell>
      <IndexTable.Cell>
        <Badge tone={status ? "success" : "critical"}>{status ? "Active" : "Inactive"}</Badge>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <InlineStack gap={"100"}>
          {/* Ensure we pass categoryId for editing */}
          <Button variant="plain" icon={EditIcon} onClick={() => handleEdit({ id, name, categoryId, status, description })} size="slim" />
          <Button variant="plain" icon={DeleteIcon} tone="critical" onClick={() => handleDelete(id)} size="slim" loading={pendingAction.type === "delete" && pendingAction.id === id} />
        </InlineStack>
      </IndexTable.Cell>
    </IndexTable.Row>
  );

  const renderProductRow = (
    { id, name, brand, hardware_type, model_number, price, markup, weight, status, brandId, htypeId, description },
    index
  ) => (
    <IndexTable.Row id={String(id)} key={id} position={index}>
      <IndexTable.Cell><Text fontWeight="bold">{name}</Text></IndexTable.Cell>
      <IndexTable.Cell>{brand?.name || "-"}</IndexTable.Cell>
      <IndexTable.Cell>{hardware_type?.name || "-"}</IndexTable.Cell>
      <IndexTable.Cell>{model_number || "-"}</IndexTable.Cell>
      <IndexTable.Cell>{price != null ? `$${price}` : "-"}</IndexTable.Cell>
      <IndexTable.Cell>{weight != null ? `${weight} kg` : "-"}</IndexTable.Cell>
      <IndexTable.Cell>
        <Badge tone={status ? "success" : "critical"}>{status ? "Active" : "Inactive"}</Badge>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <InlineStack gap={"100"}>
          <Button variant="plain" icon={EditIcon} onClick={() => handleEdit({ id, name, brandId, htypeId, model_number, price, markup, weight, status, description })} size="slim" />
          <Button variant="plain" icon={DeleteIcon} tone="critical" onClick={() => handleDelete(id)} size="slim" loading={pendingAction.type === "delete" && pendingAction.id === id} />
        </InlineStack>
      </IndexTable.Cell>
    </IndexTable.Row>
  );

  return (
    <Frame>
      <Page
        backAction={{ url: "/app/configuration" }}
        subtitle="Manage hardware brands, categories, types, and products"
        fullWidth
        title="Hardware Management"
        primaryAction={{ content: `Add ${tabs[selectedTab].content.replace('Hardware ', '')}`, icon: PlusIcon, onAction: toggleModal }}
      >
        <Layout>
          <Layout.Section>
        <div style={{marginBottom:'3%'}}>
              <Card padding="0">
              <Tabs tabs={tabs} selected={selectedTab} onSelect={handleTabChange}>
                <div style={{ marginTop: "2%" }}>
                  <Box padding="0">
                    {/* BRANDS TAB (0) */}
                    {selectedTab === 0 && (
                      brands.length ? (
                        <IndexTable
                          resourceName={{ singular: "brand", plural: "brands" }}
                          itemCount={brands.length}
                          headings={[{ title: "Name" }, { title: "URL" }, { title: "Description" }, { title: "Status" }, { title: "Actions" }]}
                          selectable={false}
                        >
                          {brands.map(renderBrandRow)}
                        </IndexTable>
                      ) : <EmptyState heading="No Brands Found" action={{ content: "Add Brand", onAction: toggleModal }} image="" />
                    )}

                    {/* CATEGORIES TAB (1) */}
                    {selectedTab === 1 && (
                      categories.length ? (
                        <IndexTable
                          resourceName={{ singular: "category", plural: "categories" }}
                          itemCount={categories.length}
                          headings={[{ title: "Name" }, { title: "Description" }, { title: "Status" }, { title: "Actions" }]}
                          selectable={false}
                        >
                          {categories.map(renderCategoryRow)}
                        </IndexTable>
                      ) : <EmptyState heading="No Categories Found" action={{ content: "Add Category", onAction: toggleModal }} image="" />
                    )}

                    {/* TYPES TAB (2) */}
                    {selectedTab === 2 && (
                      types.length ? (
                        <IndexTable
                          resourceName={{ singular: "type", plural: "types" }}
                          itemCount={types.length}
                          headings={[{ title: "Name" }, { title: "Category" }, { title: "Description" }, { title: "Status" }, { title: "Actions" }]}
                          selectable={false}
                        >
                          {types.map(renderTypeRow)}
                        </IndexTable>
                      ) : <EmptyState heading="No Types Found" action={{ content: "Add Type", onAction: toggleModal }} image="" />
                    )}

                    {/* PRODUCTS TAB (3) */}
                    {selectedTab === 3 && (
                      products.length ? (
                        <IndexTable
                          resourceName={{ singular: "product", plural: "products" }}
                          itemCount={products.length}
                          headings={[{ title: "Name" }, { title: "Brand" }, { title: "Type" }, { title: "Model #" }, { title: "Price" }, { title: "Weight" }, { title: "Status" }, { title: "Actions" }]}
                          selectable={false}
                        >
                          {products.map(renderProductRow)}
                        </IndexTable>
                      ) : <EmptyState heading="No Products Found" action={{ content: "Add Product", onAction: toggleModal }} image="" />
                    )}
                  </Box>
                </div>
              </Tabs>
            </Card>
        </div>
          </Layout.Section>
        </Layout>

        {/* FORM MODAL */}
        <Modal
          open={modalOpen}
          onClose={toggleModal}
          title={`${activeItem ? "Edit" : "New"} ${tabs[selectedTab].content.replace('Hardware ', '')}`}
          primaryAction={{
            content: pendingAction.type === "save" && (pendingAction.id === activeItem?.id || !activeItem) ? "Saving..." : "Save",
            onAction: () => document.getElementById("hardware-form")?.requestSubmit(),
            disabled: pendingAction.type === "save",
          }}
          secondaryActions={[{ content: "Cancel", onAction: toggleModal }]}
        >
          <Modal.Section>
            <form id="hardware-form" onSubmit={handleFormSubmit}>
              <FormLayout>
                <TextField label="Name" name="name" value={form.name} onChange={(v) => updateForm("name", v)} autoComplete="off" required />
                {errors.name && <InlineError message={errors.name} />}

                {/* BRANDS FORM */}
                {selectedTab === 0 && (
                  <>
                    <TextField label="Website URL" name="url" value={form.url} onChange={(v) => updateForm("url", v)} autoComplete="off" type="url" />
                    {errors.url && <InlineError message={errors.url} />}
                    <TextField label="Description" name="description" value={form.description} onChange={(v) => updateForm("description", v)} multiline={3} />
                  </>
                )}

                {/* CATEGORIES FORM (NEW) */}
                {selectedTab === 1 && (
                  <>
                    <TextField label="Description" name="description" value={form.description} onChange={(v) => updateForm("description", v)} multiline={3} />
                  </>
                )}

                {/* TYPES FORM */}
                {selectedTab === 2 && (
                  <>
                    <Select
                      label="Category"
                      name="categoryId"
                      options={[
                        { label: "Select Category", value: "" },
                        ...categories.map((c) => ({ label: c.name, value: String(c.id) }))
                      ]}
                      value={form.categoryId}
                      onChange={(v) => updateForm("categoryId", v)}
                    />
                    <TextField label="Description" name="description" value={form.description} onChange={(v) => updateForm("description", v)} multiline={3} />
                  </>
                )}

                {/* PRODUCTS FORM */}
                {selectedTab === 3 && (
                  <>
                    <FormLayout.Group condensed>
                      <Select
                        label="Brand"
                        name="brandId"
                        options={[{ label: "Select Brand", value: "" }, ...brands.map((b) => ({ label: b.name, value: String(b.id) }))]}
                        value={form.brandId}
                        onChange={(v) => updateForm("brandId", v)}
                      />
                      {errors.brandId && <InlineError message={errors.brandId} />}

                      <Select
                        label="Hardware Type"
                        name="htypeId"
                        options={[{ label: "None", value: "" }, ...types.map((t) => ({ label: t.name, value: String(t.id) }))]}
                        value={form.htypeId}
                        onChange={(v) => updateForm("htypeId", v)}
                      />
                      <TextField
                        label="Weight (kg)"
                        name="weight"
                        type="number"
                        value={form.weight}
                        onChange={(v) => updateForm("weight", v)}
                        min="0"
                      />
                    </FormLayout.Group>

                    <div style={{ marginTop: '4%', marginBottom: "4%" }}>
                      <FormLayout.Group condensed>
                        <TextField label="Model Number" name="model_number" value={form.model_number} onChange={(v) => updateForm("model_number", v)} autoComplete="off" />
                        <TextField label="Price" name="price" type="number" value={form.price} onChange={(v) => updateForm("price", v)} prefix="$" />
                        <TextField label="Markup (%)" name="markup" type="number" value={form.markup} onChange={(v) => updateForm("markup", v)} />
                      </FormLayout.Group>
                    </div>

                    {errors.price && <InlineError message={errors.price} />}
                    {errors.markup && <InlineError message={errors.markup} />}
                    {errors.weight && <InlineError message={errors.weight} />}

                    <TextField label="Description" name="description" value={form.description} onChange={(v) => updateForm("description", v)} multiline={3} />
                  </>
                )}

                <Checkbox
                  label="Active"
                  checked={form.status === "true"}
                  onChange={(checked) => updateForm("status", checked ? "true" : "false")}
                />
              </FormLayout>
            </form>
          </Modal.Section>
        </Modal>

        {/* DELETE CONFIRMATION MODAL */}
        <Modal
          open={deleteModal.open}
          onClose={cancelDelete}
          title="Confirm Delete"
          primaryAction={{
            content: pendingAction.type === "delete" ? "Deleting..." : "Yes, Delete",
            destructive: true,
            onAction: confirmDelete,
            disabled: pendingAction.type === "delete",
          }}
          secondaryActions={[{ content: "Cancel", onAction: cancelDelete }]}
        >
          <Modal.Section>
            <Text>Are you sure you want to delete this item? This may affect related data.</Text>
          </Modal.Section>
        </Modal>

        {toast.show && (
          <Toast
            content={toast.content}
            error={toast.error}
            onDismiss={() => setToast((prev) => ({ ...prev, show: false }))}
          />
        )}
      </Page>
    </Frame>
  );
}