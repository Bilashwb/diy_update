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
  BlockStack,
  Box,
  Divider,
  InlineStack // Added InlineStack
} from "@shopify/polaris";
import { PlusIcon } from "@shopify/polaris-icons";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

// Import the table component
import { DepotTable } from "../components/Depot/DepotTable";

// ---------------------------------------------
// HELPER: Default Timing Structure
// ---------------------------------------------
const DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// Initialize with isOpen flag
const DEFAULT_TIMING = DAYS_OF_WEEK.map((day) => ({
  day,
  open: "09:00",
  close: "17:00",
  isOpen: day !== "Saturday" && day !== "Sunday",
}));

// ---------------------------------------------
// ACTION
// ---------------------------------------------
export const action = async ({ request }) => {
  await authenticate.admin(request);

  const formData = await request.formData();
  const data = { ...Object.fromEntries(formData) };
  
  const intent = data.intent?.toString().trim().toLowerCase() || "";
  const id = data.id ? Number(data.id) : null;

  // Parse Timing JSON back to object
  let timingData = [];
  if (data.timing) {
    try {
      timingData = JSON.parse(data.timing);
    } catch (e) {
      timingData = [];
    }
  }

  const cleanData = {
    name: data.name || "",
    address: data.address || "",
    suburb: data.suburb || "",
    state: data.state || "",
    companyName: data.companyName || "",
    postcode: data.postcode ? Number(data.postcode) : 0,
    isActive: data.isActive === "true",
    timing: timingData, 
  };

  try {
    if (intent === "delete") {
      await prisma.depotLocations.delete({ where: { id } });
      return json({ status: "success", message: "Depot deleted successfully" });
    }
    if (intent === "create") {
      await prisma.depotLocations.create({ data: cleanData });
      return json({ status: "success", message: "Depot created successfully" });
    }
    if (intent === "update") {
      await prisma.depotLocations.update({ where: { id }, data: cleanData });
      return json({ status: "success", message: "Depot updated successfully" });
    }
    return json({ status: "error", message: "Unknown action" });
  } catch (err) {
    console.error("ACTION ERROR:", err);
    return json({ status: "error", message: err.message }, { status: 500 });
  }
};

// ---------------------------------------------
// LOADER
// ---------------------------------------------
export const loader = async ({ request }) => {
  await authenticate.admin(request);
  const depots = await prisma.depotLocations.findMany({ 
    orderBy: { id: "desc" } 
  });
  return json({ depots });
};

// ---------------------------------------------
// COMPONENT
// ---------------------------------------------
export default function DepotLocationsPage() {
  const { depots } = useLoaderData();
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
    address: "",
    suburb: "",
    state: "",
    postcode: "",
    companyName: "",
    isActive: "true",
    timing: JSON.parse(JSON.stringify(DEFAULT_TIMING))
  });

  const resetForm = () => {
    setForm({
      name: "",
      address: "",
      suburb: "",
      state: "",
      postcode: "",
      companyName: "",
      isActive: "true",
      timing: JSON.parse(JSON.stringify(DEFAULT_TIMING))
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
    
    // Merge saved timing with default structure 
    // This ensures if we add new fields (like isOpen) later, old records don't break
    let currentTiming = item.timing;
    
    if (!Array.isArray(currentTiming) || currentTiming.length === 0) {
      currentTiming = JSON.parse(JSON.stringify(DEFAULT_TIMING));
    } else {
        // Map over default to ensure all days exist, filling from DB where possible
        currentTiming = DEFAULT_TIMING.map(def => {
            const found = currentTiming.find(t => t.day === def.day);
            return found ? { ...def, ...found } : def;
        });
    }

    setForm({
      name: item.name,
      address: item.address,
      suburb: item.suburb,
      state: item.state,
      postcode: item.postcode,
      companyName: item.companyName || "",
      isActive: String(item.isActive),
      timing: currentTiming
    });
    setModalOpen(true);
  };

  // Handle updates to the timing array
  const handleTimingChange = (index, field, value) => {
    const newTiming = [...form.timing];
    newTiming[index] = { ...newTiming[index], [field]: value };
    setForm({ ...form, timing: newTiming });
  };

  // Save
  const handleSave = () => {
    const fd = new FormData();
    fd.append("intent", activeId ? "update" : "create");
    if (activeId) fd.append("id", activeId);
    
    fd.append("name", form.name);
    fd.append("address", form.address);
    fd.append("suburb", form.suburb);
    fd.append("state", form.state);
    fd.append("postcode", form.postcode);
    fd.append("companyName", form.companyName);
    fd.append("isActive", form.isActive);
    
    // Stringify JSON for transport
    fd.append("timing", JSON.stringify(form.timing));

    submit(fd, { method: "POST" });
  };

  // Delete handlers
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
        backAction={{ url: "/app/operations" }}
        title="Depot Locations"
        primaryAction={{
          content: "Create Depot",
          icon: PlusIcon,
          onAction: toggleModal
        }}
        fullWidth
      >
        <Layout>
          <Layout.Section>
            <Card padding="0">
              <DepotTable 
                depots={depots}
                onEdit={handleEdit}
                onDelete={handleDelete}
                isDeleting={isDeleting}
              />
            </Card>
          </Layout.Section>
        </Layout>

        {/* CREATE / EDIT MODAL */}
        <Modal
          open={modalOpen}
          onClose={toggleModal}
          title={activeId ? "Edit Depot" : "Create New Depot"}
          primaryAction={{
            content: isSaving ? "Saving..." : "Save",
            onAction: handleSave,
            disabled: isSaving
          }}
          secondaryActions={[{ content: "Cancel", onAction: toggleModal }]}
          large
        >
          <Modal.Section>
            <FormLayout>
              <FormLayout.Group>
                <TextField
                  label="Location Name"
                  value={form.name}
                  onChange={(v) => setForm({ ...form, name: v })}
                  autoComplete="off"
                  placeholder="e.g. Melbourne Central"
                />
                <TextField
                  label="Company Name"
                  value={form.companyName}
                  onChange={(v) => setForm({ ...form, companyName: v })}
                  autoComplete="off"
                />
              </FormLayout.Group>

              <TextField
                label="Address"
                value={form.address}
                onChange={(v) => setForm({ ...form, address: v })}
                autoComplete="off"
              />

              <FormLayout.Group condensed>
                <TextField
                  label="Suburb"
                  value={form.suburb}
                  onChange={(v) => setForm({ ...form, suburb: v })}
                  autoComplete="off"
                />
                <TextField
                  label="State"
                  value={form.state}
                  onChange={(v) => setForm({ ...form, state: v })}
                  autoComplete="off"
                />
                <TextField
                  label="Postcode"
                  type="number"
                  value={form.postcode}
                  onChange={(v) => setForm({ ...form, postcode: v })}
                  autoComplete="off"
                />
              </FormLayout.Group>

              <Checkbox
                label="Is Active Location"
                checked={form.isActive === "true"}
                onChange={(checked) =>
                  setForm({ ...form, isActive: checked ? "true" : "false" })
                }
              />

              <Divider />
              <Text variant="headingSm" as="h3">Operating Hours</Text>

              <BlockStack gap="400">
                {form.timing.map((t, index) => (
                  <InlineStack key={t.day} align="start" blockAlign="center" gap="400">
                    <div style={{ width: "120px" }}>
                      <Checkbox
                        label={t.day}
                        checked={t.isOpen}
                        onChange={(val) => handleTimingChange(index, "isOpen", val)}
                      />
                    </div>
                    
                    {t.isOpen ? (
                      <InlineStack gap="200">
                        <TextField
                          label="Open"
                          labelHidden
                          type="time"
                          value={t.open}
                          onChange={(val) => handleTimingChange(index, "open", val)}
                          autoComplete="off"
                        />
                        <div style={{marginTop: '8px'}}>
                            <Text as="span" tone="subdued">to</Text>
                        </div>
                        <TextField
                          label="Close"
                          labelHidden
                          type="time"
                          value={t.close}
                          onChange={(val) => handleTimingChange(index, "close", val)}
                          autoComplete="off"
                        />
                      </InlineStack>
                    ) : (
                        <div style={{marginTop: '4px'}}>
                            <Text as="span" tone="subdued">Closed</Text>
                        </div>
                    )}
                  </InlineStack>
                ))}
              </BlockStack>

            </FormLayout>
          </Modal.Section>
        </Modal>

        {/* DELETE CONFIRM MODAL */}
        {deleteModalOpen && (
          <Modal
            open={deleteModalOpen}
            onClose={() => setDeleteModalOpen(false)}
            title="Delete Depot"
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