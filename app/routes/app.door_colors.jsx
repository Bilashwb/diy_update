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
  Modal,
  FormLayout,
  TextField,
  Text,
  Frame,
  Toast,
  Checkbox,
  ChoiceList,
  Box,
  Scrollable
} from "@shopify/polaris";
import { PlusIcon } from "@shopify/polaris-icons";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { DoorColorsTable } from "../components/Door/DoorColorsTable";

// ---------------------------------------------
// ACTION (Server-Side)
// ---------------------------------------------
export const action = async ({ request }) => {
  await authenticate.admin(request);
  const formData = await request.formData();
  const data = { ...Object.fromEntries(formData) };

  const intent = data.intent?.toString().trim().toLowerCase() || "";
  const id = data.id ? Number(data.id) : null;

  // 1. Validate Form Data
  const errors = {};
  if (!data.name) errors.name = "Color name is required.";
  
  // If there are validation errors, return them immediately
  if (Object.keys(errors).length > 0) {
    return json({ status: "validationError", errors });
  }

  // 2. Parse Related IDs
  let selectedStyleIds = [];
  if (data.selectedStyles) {
    try {
      selectedStyleIds = JSON.parse(data.selectedStyles).map((sId) => Number(sId));
    } catch (e) {
      console.error("Error parsing selectedStyles", e);
    }
  }

  // 3. Prepare Clean Data Object
  const cleanData = {
    name: data.name || "",
    hexcode: data.hexcode || "",
    supplierCode: data.supplierCode || "",
    brandName: data.brandName || "",
    description: data.description || "",
    surcharge: data.surcharge ? Number(data.surcharge) : 0,
    status: data.status === "true",
  };

  try {
    if (intent === "delete") {
      await prisma.doorColor.delete({ where: { id } });
      return json({ status: "success", message: "Color deleted successfully" });
    }

    if (intent === "create") {
      await prisma.doorColor.create({
        data: {
          ...cleanData,
          doorStyles: {
            connect: selectedStyleIds.map((sid) => ({ id: sid }))
          }
        }
      });
      return json({ status: "success", message: "Color created successfully" });
    }

    if (intent === "update") {
      await prisma.doorColor.update({
        where: { id },
        data: {
          ...cleanData,
          doorStyles: {
            set: selectedStyleIds.map((sid) => ({ id: sid }))
          }
        }
      });
      return json({ status: "success", message: "Color updated successfully" });
    }

    return json({ status: "error", message: "Unknown action" });
  } catch (err) {
    console.error("ACTION ERROR:", err);
    return json({ status: "error", message: err.message }, { status: 500 });
  }
};

// ---------------------------------------------
// LOADER (Server-Side)
// ---------------------------------------------
export const loader = async ({ request }) => {
  await authenticate.admin(request);
  const colors = await prisma.doorColor.findMany({
    include: {
      doorStyles: { select: { id: true, name: true } }
    },
    orderBy: { id: "desc" }
  });
  const allStyles = await prisma.doorStyle.findMany({
    where: { status: true },
    select: { id: true, name: true }
  });
  return json({ colors, allStyles });
};

// ---------------------------------------------
// MAIN COMPONENT
// ---------------------------------------------
export default function DoorColorsPage() {
  const { colors, allStyles } = useLoaderData();
  const submit = useSubmit();
  const actionData = useActionData();
  const nav = useNavigation();

  const isSaving = nav.state === "submitting" && nav.formData?.get("intent") !== "delete";
  const isDeleting = nav.state === "submitting" && nav.formData?.get("intent") === "delete";

  const [modalOpen, setModalOpen] = useState(false);
  const [activeId, setActiveId] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Form State
  const [form, setForm] = useState({
    name: "",
    hexcode: "",
    supplierCode: "",
    brandName: "",
    description: "",
    surcharge: "",
    status: "true",
    selectedStyles: []
  });

  // Validation State
  const [errors, setErrors] = useState({});

  const resetForm = () => {
    setForm({ 
      name: "", 
      hexcode: "", 
      supplierCode: "",
      brandName: "",
      description: "",
      surcharge: "", 
      status: "true", 
      selectedStyles: [] 
    });
    setErrors({});
    setActiveId(null);
  };

  const toggleModal = () => {
    if (modalOpen) resetForm();
    setModalOpen(!modalOpen);
  };

  // Handle Server Responses
  useEffect(() => {
    if (!actionData) return;
    
    if (actionData.status === "validationError") {
      setErrors(actionData.errors);
      setToastMsg("Please fix the errors in the form.");
    } 
    else if (actionData.status === "success") {
      setToastMsg(actionData.message);
      toggleModal();
    } 
    else if (actionData.status === "error") {
      setToastMsg(`Error: ${actionData.message}`);
    }
  }, [actionData]);

  const handleEdit = (item) => {
    setActiveId(item.id);
    setForm({
      name: item.name,
      hexcode: item.hexcode || "",
      supplierCode: item.supplierCode || "",
      brandName: item.brandName || "",
      description: item.description || "",
      surcharge: item.surcharge || 0,
      status: String(item.status),
      selectedStyles: item.doorStyles.map((s) => String(s.id))
    });
    setErrors({}); // clear errors when opening edit
    setModalOpen(true);
  };

  // Client-Side Validation & Submit
  const handleSave = () => {
    const newErrors = {};
    if (!form.name.trim()) newErrors.name = "Color Name is required";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const fd = new FormData();
    fd.append("intent", activeId ? "update" : "create");
    if (activeId) fd.append("id", activeId);
    
    fd.append("name", form.name);
    fd.append("hexcode", form.hexcode);
    fd.append("supplierCode", form.supplierCode);
    fd.append("brandName", form.brandName);
    fd.append("description", form.description);
    fd.append("surcharge", form.surcharge);
    fd.append("status", form.status);
    fd.append("selectedStyles", JSON.stringify(form.selectedStyles));
    
    submit(fd, { method: "POST" });
  };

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

  const styleChoices = allStyles.map((s) => ({
    label: s.name,
    value: String(s.id)
  }));

  return (
    <Frame>
      <Page
        backAction={{ url: "/app/configuration" }}
        title="Door Colors"
        secondaryActions={[
          { content: "Door Finish", url: '/app/door_finish' },
          { content: "Door Style", url: '/app/door_styles' }
        ]}
        primaryAction={{
          content: "Create Color",
          icon: PlusIcon,
          onAction: toggleModal
        }}
        fullWidth
      >
        <Layout>
          <Layout.Section>
            <Card padding="0">
              {/* TABLE COMPONENT */}
              <DoorColorsTable 
                colors={colors}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onCreate={toggleModal}
                isDeleting={isDeleting}
              />
            </Card>
          </Layout.Section>
        </Layout>

        {/* CREATE / EDIT MODAL */}
        <Modal
          open={modalOpen}
          onClose={toggleModal}
          title={activeId ? "Edit Door Color" : "Create Door Color"}
          primaryAction={{
            content: isSaving ? "Saving..." : "Save",
            onAction: handleSave,
            disabled: isSaving
          }}
          secondaryActions={[{ content: "Cancel", onAction: toggleModal }]}
        >
          <Modal.Section>
            <FormLayout>
              
              {/* ROW 1: Basic Info */}
              <FormLayout.Group>
                <TextField
                  label="Color Name"
                  value={form.name}
                  onChange={(v) => {
                    setForm({ ...form, name: v });
                    if (errors.name) setErrors({ ...errors, name: null });
                  }}
                  autoComplete="off"
                  error={errors.name}
                />
                <TextField
                  label="Hex Code"
                  value={form.hexcode}
                  onChange={(v) => setForm({ ...form, hexcode: v })}
                  autoComplete="off"
                  placeholder="#FFFFFF"
                  prefix={
                    <div
                      style={{
                        width: "16px",
                        height: "16px",
                        borderRadius: "2px",
                        backgroundColor: form.hexcode || "transparent",
                        border: "1px solid #ccc"
                      }}
                    />
                  }
                />
              </FormLayout.Group>

              {/* ROW 2: Supplier Info */}
              <FormLayout.Group>
                <TextField
                  label="Brand Name"
                  value={form.brandName}
                  onChange={(v) => setForm({ ...form, brandName: v })}
                  autoComplete="off"
                />
                <TextField
                  label="Supplier Code"
                  value={form.supplierCode}
                  onChange={(v) => setForm({ ...form, supplierCode: v })}
                  autoComplete="off"
                />
              </FormLayout.Group>

              {/* ROW 3: Pricing & Status */}
              <FormLayout.Group>
                <TextField
                  label="Surcharge ($)"
                  type="number"
                  helpText="Extra cost for this color (optional)"
                  value={form.surcharge}
                  onChange={(v) => setForm({ ...form, surcharge: v })}
                  autoComplete="off"
                />
                <div style={{ marginTop: '28px' }}>
                  <Checkbox
                    label="Active"
                    checked={form.status === "true"}
                    onChange={(checked) =>
                      setForm({ ...form, status: checked ? "true" : "false" })
                    }
                  />
                </div>
              </FormLayout.Group>

              {/* ROW 4: Description */}
              <TextField
                label="Description"
                value={form.description}
                onChange={(v) => setForm({ ...form, description: v })}
                autoComplete="off"
                multiline={3}
              />

              {/* ROW 5: Door Style Relationships */}
              <div style={{ marginTop: '1rem' }}>
                <Text variant="headingSm" as="h6">Available on Door Styles</Text>
                <Text tone="subdued" as="p">Select which styles allow this color.</Text>
                
                <Box
                  paddingBlockStart="200"
                  paddingBlockEnd="200"
                  borderColor="border"
                  borderWidth="025"
                  borderRadius="200"
                  minHeight="150px"
                >
                  <Scrollable style={{ height: '200px' }} shadow>
                    <div style={{ padding: '10px' }}>
                      {allStyles.length > 0 ? (
                        <ChoiceList
                          allowMultiple
                          title=""
                          titleHidden
                          choices={styleChoices}
                          selected={form.selectedStyles}
                          onChange={(value) => setForm({ ...form, selectedStyles: value })}
                        />
                      ) : (
                        <Text tone="critical">No Door Styles created yet.</Text>
                      )}
                    </div>
                  </Scrollable>
                </Box>
              </div>

            </FormLayout>
          </Modal.Section>
        </Modal>

        {/* DELETE CONFIRM MODAL */}
        {deleteModalOpen && (
          <Modal
            open={deleteModalOpen}
            onClose={() => setDeleteModalOpen(false)}
            title="Delete Door Color"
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
                <strong>{deleteTarget?.name}</strong>?
              </Text>
            </Modal.Section>
          </Modal>
        )}

        {toastMsg && <Toast content={toastMsg} onDismiss={() => setToastMsg(null)} />}
      </Page>
    </Frame>
  );
}