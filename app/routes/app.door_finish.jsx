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
  BlockStack, // Layout component for spacing
  Box
} from "@shopify/polaris";
import { PlusIcon } from "@shopify/polaris-icons";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { DoorFinishesTable } from "../components/Door/DoorFinishesTable";

// ---------------------------------------------
// ACTION (SERVER SIDE)
// ---------------------------------------------
export const action = async ({ request }) => {
  await authenticate.admin(request);
  const formData = await request.formData();
  const data = { ...Object.fromEntries(formData) };

  const intent = data.intent?.toString().trim().toLowerCase() || "";
  const id = data.id ? Number(data.id) : null;

  // Parse styleIds from JSON string (sent from frontend)
  let styleIds = [];
  if (data.styleIds) {
    try {
      styleIds = JSON.parse(data.styleIds).map((sid) => Number(sid));
    } catch (e) {
      console.error("Failed to parse styleIds", e);
    }
  }

  // Base data object (scalars)
  const baseData = {
    name: data.name || "",
    finish: data.finish || "",
    price: data.price ? Number(data.price) : 0,
    status: data.status === "true",
  };

  try {
    if (intent === "delete") {
      await prisma.doorFinishes.delete({ where: { id } });
      return json({ status: "success", message: "Finish deleted successfully" });
    }

    if (intent === "create") {
      await prisma.doorFinishes.create({
        data: {
          ...baseData,
          // CONNECT relations for Many-to-Many
          styles: {
            connect: styleIds.map((sid) => ({ id: sid })),
          },
        },
      });
      return json({ status: "success", message: "Finish created successfully" });
    }

    if (intent === "update") {
      await prisma.doorFinishes.update({
        where: { id },
        data: {
          ...baseData,
          // SET relations (replaces existing links with new selection)
          styles: {
            set: styleIds.map((sid) => ({ id: sid })),
          },
        },
      });
      return json({ status: "success", message: "Finish updated successfully" });
    }

    return json({ status: "error", message: "Unknown action" });
  } catch (err) {
    console.error(err);
    return json({ status: "error", message: err.message }, { status: 500 });
  }
};

// ---------------------------------------------
// LOADER (SERVER SIDE)
// ---------------------------------------------
export const loader = async ({ request }) => {
  await authenticate.admin(request);
  
  // Fetch finishes AND their connected styles
  const finishes = await prisma.doorFinishes.findMany({
    include: {
      styles: { // Updated from 'style' to 'styles' (plural)
        select: { id: true, name: true }
      } 
    },
    orderBy: { id: "desc" }
  });

  // Fetch all available styles for the selection list
  const styles = await prisma.doorStyle.findMany({
    select: { id: true, name: true },
    orderBy: { name: "asc" }
  });

  return json({ finishes, styles });
};

// ---------------------------------------------
// MAIN COMPONENT
// ---------------------------------------------
export default function DoorFinishesPage() {
  const { finishes, styles } = useLoaderData();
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
    finish: "",
    price: "",
    status: "true",
    selectedStyleIds: [] // Changed from single styleId to array
  });

  const resetForm = () => {
    setForm({ 
      name: "", 
      finish: "", 
      price: "", 
      status: "true", 
      selectedStyleIds: [] 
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

  const handleEdit = (item) => {
    setActiveId(item.id);
    setForm({
      name: item.name,
      finish: item.finish || "",
      price: item.price || 0,
      status: String(item.status),
      // Map the connected styles to an array of ID strings
      selectedStyleIds: item.styles ? item.styles.map((s) => String(s.id)) : []
    });
    setModalOpen(true);
  };

  const handleSave = () => {
    const fd = new FormData();
    fd.append("intent", activeId ? "update" : "create");
    if (activeId) fd.append("id", activeId);
    
    fd.append("name", form.name);
    fd.append("finish", form.finish);
    fd.append("price", form.price);
    fd.append("status", form.status);
    
    // Send array as JSON string
    fd.append("styleIds", JSON.stringify(form.selectedStyleIds));
    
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

  // Convert styles to choices format
  const styleChoices = styles.map((s) => ({
    label: s.name,
    value: String(s.id),
  }));

  return (
    <Frame>
      <Page
        backAction={{ url: "/app/configuration" }}
        title="Door Finishes"
        secondaryActions={[
          { content: "Door Color", url: '/app/door_colors' },
          { content: "Door Style", url: '/app/door_styles' }
        ]}
        primaryAction={{
          content: "Create Finish",
          icon: PlusIcon,
          onAction: toggleModal
        }}
        fullWidth
      >
        <Layout>
          <Layout.Section>
            <Card padding="0">
              <DoorFinishesTable 
                finishes={finishes}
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
          title={activeId ? "Edit Door Finish" : "Create Door Finish"}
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
                  label="Finish Name"
                  placeholder="e.g. Premium Matte White"
                  value={form.name}
                  onChange={(v) => setForm({ ...form, name: v })}
                  autoComplete="off"
                />
                <TextField
                  label="Finish Type"
                  placeholder="e.g. Matte, Gloss, Woodgrain"
                  value={form.finish}
                  onChange={(v) => setForm({ ...form, finish: v })}
                  autoComplete="off"
                />
              </FormLayout.Group>

              <FormLayout.Group>
                <TextField
                  label="Price ($)"
                  type="number"
                  value={String(form.price)}
                  onChange={(v) => setForm({ ...form, price: v })}
                  autoComplete="off"
                />
                <Checkbox
                  label="Active"
                  checked={form.status === "true"}
                  onChange={(checked) =>
                    setForm({ ...form, status: checked ? "true" : "false" })
                  }
                />
              </FormLayout.Group>

              {/* Multi-Select for Styles */}
              <BlockStack gap="200">
                <Text variant="headingSm" as="h6">Associated Door Styles</Text>
                <Box 
                  padding="200" 
                  borderColor="border" 
                  borderWidth="025" 
                  borderRadius="200"
                  maxHeight="200px" // Limits height if many styles
                  overflowY="scroll" // Adds scrollbar for many styles
                >
                  <ChoiceList
                    allowMultiple
                    title="Select styles applied to this finish"
                    titleHidden
                    choices={styleChoices}
                    selected={form.selectedStyleIds}
                    onChange={(val) => setForm({ ...form, selectedStyleIds: val })}
                  />
                </Box>
              </BlockStack>

            </FormLayout>
          </Modal.Section>
        </Modal>

        {/* DELETE CONFIRM MODAL */}
        {deleteModalOpen && (
          <Modal
            open={deleteModalOpen}
            onClose={() => setDeleteModalOpen(false)}
            title="Delete Door Finish"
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