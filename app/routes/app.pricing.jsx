import { useState, useEffect } from "react";
import { json } from "@remix-run/node";
import {
  useLoaderData,
  useSubmit,
  useActionData,
  useNavigation
} from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  Button,
  Modal,
  FormLayout,
  TextField,
  Text,
  Badge,
  InlineStack,
  BlockStack,
  EmptyState,
  Frame,
  Toast,
  InlineGrid,
  Divider,
  Box
} from "@shopify/polaris";
import {
  PlusIcon,
  DeleteIcon,
  EditIcon
} from "@shopify/polaris-icons";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

// ---------------------------------------------
// ACTION
// ---------------------------------------------
export const action = async ({ request }) => {
  await authenticate.admin(request);

  const formData = await request.formData();
  const data = { ...Object.fromEntries(formData) };



  const intent = data.intent?.toString().trim().toLowerCase() || "";
  const id = data.id ? Number(data.id) : null;

  // Basic Slug formatter (replace spaces with hyphens, lowercase)
  const formatSlug = (str) =>
    str ? str.toLowerCase().trim().replace(/[\s\W-]+/g, "-") : "";

  const cleanData = {
    title: data.title || "",
    description: data.description || null,
    slug: formatSlug(data.slug), // Ensure slug format
    label: data.label || null,
    value: data.value ? parseFloat(data.value) : null,
    unit: data.unit || "",
    note: data.note || "",
  };

  try {
    // DELETE
    if (intent === "delete") {
      await prisma.pricing.delete({ where: { id } });
      return json({ status: "success", message: "Pricing deleted successfully" });
    }

    // CREATE
    if (intent === "create") {
      // Check for unique slug collision manually if needed, or let Prisma throw
      const existing = await prisma.pricing.findUnique({ where: { slug: cleanData.slug }});
      if(existing) return json({ status: "error", message: "Slug must be unique." });

      await prisma.pricing.create({ data: cleanData });
      return json({ status: "success", message: "Pricing created successfully" });
    }

    // UPDATE
    if (intent === "update") {
      await prisma.pricing.update({ where: { id }, data: cleanData });
      return json({ status: "success", message: "Pricing updated successfully" });
    }

    return json({ status: "error", message: "Unknown action" });

  } catch (err) {
    console.error("ACTION ERROR:", err);
    // Prisma unique constraint error code is P2002
    if (err.code === 'P2002') {
      return json({ status: "error", message: "Slug already exists. Please use a unique slug." });
    }
    return json({ status: "error", message: err.message }, { status: 500 });
  }
};

// ---------------------------------------------
// LOADER
// ---------------------------------------------
export const loader = async ({ request }) => {
  await authenticate.admin(request);
  // Fetch pricing items
  const pricingItems = await prisma.pricing.findMany({
    orderBy: { createdAt: "asc" }
  });
  return json({ pricingItems });
};

// ---------------------------------------------
// COMPONENT
// ---------------------------------------------
export default function PricingPage() {
  const { pricingItems } = useLoaderData();
  const submit = useSubmit();
  const actionData = useActionData();
  const nav = useNavigation();

  const isSaving =
    nav.state === "submitting" && nav.formData?.get("intent") !== "delete";
  const isDeleting =
    nav.state === "submitting" && nav.formData?.get("intent") === "delete";

  const [modalOpen, setModalOpen] = useState(false);
  const [activeId, setActiveId] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);

  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Form State
  const [form, setForm] = useState({
    title: "",
    slug: "",
    description: "",
    label: "",
    value: "",
    unit: "",
    note: ""
  });

  const resetForm = () => {
    setForm({
      title: "",
      slug: "",
      description: "",
      label: "",
      value: "",
      unit: "",
      note: ""
    });
    setActiveId(null);
  };

  const toggleModal = () => {
    if (modalOpen) resetForm();
    setModalOpen(!modalOpen);
  };

  useEffect(() => {
    if (!actionData) return;

    if (actionData.status === "success") {
      setToastMsg(actionData.message);
      toggleModal();
    } else if (actionData.status === "error") {
      setToastMsg(`Error: ${actionData.message}`);
    }
  }, [actionData]);

  // Handle Edit Click
  const handleEdit = (item) => {
    setActiveId(item.id);
    setForm({
      title: item.title,
      slug: item.slug,
      description: item.description || "",
      label: item.label || "",
      value: item.value ? String(item.value) : "",
      unit: item.unit,
      note: item.note
    });
    setModalOpen(true);
  };

  // Save Function
  const handleSave = () => {
    const fd = new FormData();

    fd.append("intent", activeId ? "update" : "create");
    if (activeId) fd.append("id", activeId);

    Object.entries(form).forEach(([key, value]) => {
        fd.append(key, value);
    });

    submit(fd, { method: "POST" });
  };

  // Delete Functions
  const handleDelete = (item) => {
    setDeleteTarget(item);
    setDeleteModalOpen(true);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const fd = new FormData();
    fd.append("intent", "delete");
    fd.append("id", deleteTarget.id);
    submit(fd, { method: "POST" });
    setDeleteModalOpen(false);
    setDeleteTarget(null);
  };

  return (
    <Frame>
      <Page
      backAction={{url:'/app/configuration'}}
        title="Pricing Settings"
        subtitle="Configure global material rates and hardware pricing for cabinet formulas"
        primaryAction={{
          content: "Add Pricing Rule",
          icon: PlusIcon,
          onAction: toggleModal
        }}
        fullWidth
      >
        <Layout>
          <Layout.Section>
           <div style={{marginBottom:"3%"}}>
             {pricingItems.length > 0 ? (
              // ---------------------------------------------------
              // GRID LAYOUT (3 Columns)
              // ---------------------------------------------------
              <InlineGrid columns={{ xs: 1, sm: 2, md: 3 }} gap="400">
                {pricingItems.map((item) => (
                  <Card key={item.id}>
                    <BlockStack gap="400">
                      
                      {/* HEADER */}
                      <BlockStack gap="200">
                        <InlineStack align="space-between">
                          <Text variant="headingMd" as="h2">
                            {item.title}
                          </Text>
                          {item.label && <Badge tone="info">{item.label}</Badge>}
                        </InlineStack>
                        <Text fontWeight="bold" tone="subdued" variant="bodyLg">
                          Formula: {item.slug}
                        </Text>
                      </BlockStack>

                      <Divider />

                      {/* BODY (Value Display) */}
                      <BlockStack gap="100" align="center">
                         <Text variant="headingxl" as="p" alignment="center">
                           
                            <Text variant="headingLg" fontWeight="bold" numeric >
                               {item.value ? item.value : "--"}    {item.unit}
                            </Text>
                         </Text>
                         {item.description && (
                            <Text as="p" tone="subdued" alignment="center">
                                {item.description}
                            </Text>
                         )}
                      </BlockStack>

                      {/* FOOTER (Note & Actions) */}
                      <Box background="bg-surface-secondary" padding="300" borderRadius="200">
                         <BlockStack gap="300">
                            <Text variant="bodyXs" tone="subdued">
                                Note: {item.note || "No notes"}
                            </Text>
                            <InlineStack align="end" gap="200">
                                <Button 
                                    icon={EditIcon} 
                                    variant="plain" 
                                    onClick={() => handleEdit(item)} 
                                    accessibilityLabel="Edit"
                                />
                                <Button 
                                    icon={DeleteIcon} 
                                    variant="plain" 
                                    tone="critical" 
                                    onClick={() => handleDelete(item)} 
                                    accessibilityLabel="Delete"
                                    loading={isDeleting && deleteTarget?.id === item.id}
                                />
                            </InlineStack>
                         </BlockStack>
                      </Box>

                    </BlockStack>
                  </Card>
                ))}
              </InlineGrid>
            ) : (
              <Card>
                <EmptyState
                  heading="No Pricing Rules Found"
                  action={{ content: "Add Pricing Rule", onAction: toggleModal }}
                  image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
                >
                  <p>Create your first pricing rule or calculation variable.</p>
                </EmptyState>
              </Card>
            )}
           </div>
          </Layout.Section>
        </Layout>

        {/* CREATE / EDIT MODAL */}
        <Modal
          open={modalOpen}
          onClose={toggleModal}
          title={activeId ? "Edit Pricing Rule" : "Create Pricing Rule"}
          primaryAction={{
            content: isSaving ? "Saving..." : "Save",
            onAction: handleSave,
            disabled: isSaving
          }}
          secondaryActions={[{ content: "Cancel", onAction: toggleModal }]}
        >
          <Modal.Section>
            <FormLayout>
              <FormLayout.Group>
                <TextField
                  label="Title"
                  value={form.title}
                  onChange={(v) => setForm({ ...form, title: v })}
                  autoComplete="off"
                />
                <TextField
                  label="Formula (Unique)"
                  value={form.slug}
                  onChange={(v) => setForm({ ...form, slug: v })}
                  helpText="Used for code references (e.g., base_price)"
                  autoComplete="off"
                />
              </FormLayout.Group>

              <FormLayout.Group>
                <TextField
                    label="Value"
                    type="number"
                    value={form.value}
                    onChange={(v) => setForm({ ...form, value: v })}
                    autoComplete="off"
                />
                <TextField
                    label="Unit"
                    placeholder="e.g. $, %, kg"
                    value={form.unit}
                    onChange={(v) => setForm({ ...form, unit: v })}
                    autoComplete="off"
                />
              </FormLayout.Group>

              <TextField
                  label="Label"
                  value={form.label}
                  onChange={(v) => setForm({ ...form, label: v })}
                  autoComplete="off"
                  helpText="Short badge text (optional)"
              />

              <TextField
                label="Description"
                value={form.description}
                onChange={(v) => setForm({ ...form, description: v })}
                multiline={2}
                autoComplete="off"
              />

              <TextField
                label="Internal Note"
                value={form.note}
                onChange={(v) => setForm({ ...form, note: v })}
                multiline={2}
                autoComplete="off"
              />

            </FormLayout>
          </Modal.Section>
        </Modal>

        {/* DELETE CONFIRM MODAL */}
        {deleteModalOpen && (
          <Modal
            open={deleteModalOpen}
            onClose={() => setDeleteModalOpen(false)}
            title="Delete Pricing Rule"
            primaryAction={{
              content: isDeleting ? "Deleting..." : "Delete",
              destructive: true,
              onAction: confirmDelete,
              disabled: isDeleting
            }}
            secondaryActions={[
              { content: "Cancel", onAction: () => setDeleteModalOpen(false) }
            ]}
          >
            <Modal.Section>
              <Text>
                Are you sure you want to delete{" "}
                <strong>{deleteTarget?.title}</strong>?
              </Text>
            </Modal.Section>
          </Modal>
        )}

        {toastMsg && <Toast content={toastMsg} onDismiss={() => setToastMsg(null)} />}
      </Page>
    </Frame>
  );
}