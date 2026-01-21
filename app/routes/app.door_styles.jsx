import { useState, useCallback, useEffect } from "react";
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
  DropZone,
  BlockStack,
  Thumbnail
} from "@shopify/polaris";
import { PlusIcon } from "@shopify/polaris-icons";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import fs from 'fs';
import path from 'path';

// Import the new component
import { DoorStylesTable } from "../components/Door/DoorStylesTable";

// ---------------------------------------------
// ACTION
// ---------------------------------------------
export const action = async ({ request }) => {
  await authenticate.admin(request);

  const data = { ...Object.fromEntries(await request.formData()) };
  let newFileName = null;

  if (data?.image_file) {
    const imageFile = data.image_file;
    const timestamp = Date.now();
    const fileExtension = path.extname(imageFile.name);
    const uniqueFileName = `${timestamp}${fileExtension}`;
    const uploadDir = path.resolve("./public/uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const filePath = path.join(uploadDir, uniqueFileName);
    const arrayBuffer = await imageFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    fs.writeFileSync(filePath, buffer);
    newFileName = `/uploads/` + uniqueFileName;
  }

  const intent = data.intent?.toString().trim().toLowerCase() || "";
  const id = data.id ? Number(data.id) : null;

  const cleanData = {
    name: data.name || "",
    description: data.description || "",
    price: data.price ? Number(data.price) : 0,
    thickness: data.thickness ? Number(data.thickness) : 0,
    weight: data.weight ? Number(data.weight) : 0,
    status: data.status === "true",
  };

  if (newFileName) {
    cleanData.image = newFileName;
  }

  try {
    if (intent === "delete") {
      await prisma.doorStyle.delete({ where: { id } });
      return json({ status: "success", message: "Style deleted successfully" });
    }
    if (intent === "create") {
      await prisma.doorStyle.create({ data: cleanData });
      return json({ status: "success", message: "Style created successfully" });
    }
    if (intent === "update") {
      await prisma.doorStyle.update({ where: { id }, data: cleanData });
      return json({ status: "success", message: "Style updated successfully" });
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
  const styles = await prisma.doorStyle.findMany({ orderBy: { id: "desc" } });
  return json({ styles });
};

// ---------------------------------------------
// COMPONENT
// ---------------------------------------------
export default function DoorStylesPage() {
  const { styles } = useLoaderData();
  const submit = useSubmit();
  const actionData = useActionData();
  const nav = useNavigation();

  const isSaving = nav.state === "submitting" && nav.formData?.get("intent") !== "delete";
  const isDeleting = nav.state === "submitting" && nav.formData?.get("intent") === "delete";

  const [modalOpen, setModalOpen] = useState(false);
  const [activeId, setActiveId] = useState(null);
  const [file, setFile] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [form, setForm] = useState({
    name: "",
    price: "",
    thickness: "",
    weight: "",
    status: "true",
    description: ""
  });

  const resetForm = () => {
    setForm({
      name: "",
      price: "",
      thickness: "",
      weight: "",
      status: "true",
      description: ""
    });
    setFile(null);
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
      price: item.price,
      thickness: item.thickness,
      weight: item.weight,
      status: String(item.status),
      description: item.description || ""
    });
    setFile(null);
    setModalOpen(true);
  };

  // DropZone
  const handleDropZoneDrop = useCallback((_drop, accepted) => {
    setFile(accepted[0]);
  }, []);

  // Save
  const handleSave = () => {
    const fd = new FormData();
    fd.append("intent", activeId ? "update" : "create");
    if (activeId) fd.append("id", activeId);
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (file) fd.append("image_file", file);
    submit(fd, { method: "POST", encType: "multipart/form-data" });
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
        backAction={{ url: "/app/configuration" }}
        title="Door Styles"
        secondaryActions={[
          { content: "Door Color", url: '/app/door_colors' },
          { content: "Door Finish", url: '/app/door_finish' }
        ]}
        primaryAction={{
          content: "Create Style",
          icon: PlusIcon,
          onAction: toggleModal
        }}
        fullWidth
      >
        <Layout>
          <Layout.Section>
            <Card padding="0">
              {/* RENDER THE NEW TABLE COMPONENT */}
              <DoorStylesTable 
                styles={styles}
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
          title={activeId ? "Edit Door Style" : "Create Door Style"}
          primaryAction={{
            content: isSaving ? "Saving..." : "Save",
            onAction: handleSave,
            disabled: isSaving
          }}
          secondaryActions={[{ content: "Cancel", onAction: toggleModal }]}
        >
          <Modal.Section>
            <FormLayout>
              
              <TextField
                label="Style Name"
                value={form.name}
                onChange={(v) => setForm({ ...form, name: v })}
                autoComplete="off"
              />

              <TextField
                label="Description"
                multiline={3}
                value={form.description}
                onChange={(v) => setForm({ ...form, description: v })}
                autoComplete="off"
              />
              
              <FormLayout.Group condensed>
                <TextField
                  label="Price ($)"
                  type="number"
                  value={form.price}
                  onChange={(v) => setForm({ ...form, price: v })}
                  autoComplete="off"
                />

                <TextField
                  label="Thickness (mm)"
                  type="number"
                  value={form.thickness}
                  onChange={(v) => setForm({ ...form, thickness: v })}
                  autoComplete="off"
                />
                <TextField
                  label="Weight (kg)"
                  type="number"
                  value={form.weight}
                  onChange={(v) => setForm({ ...form, weight: v })}
                  autoComplete="off"
                />
              </FormLayout.Group>

              <FormLayout.Group>
                <Checkbox
                  label="Active"
                  checked={form.status === "true"}
                  onChange={(checked) =>
                    setForm({ ...form, status: checked ? "true" : "false" })
                  }
                />
              </FormLayout.Group>

              <BlockStack gap="200">
                <Text>Door Image</Text>
                <DropZone allowMultiple={false} accept="image/*" onDrop={handleDropZoneDrop}>
                  {file ? (
                    <BlockStack alignment="center">
                      <Thumbnail size="large" source={URL.createObjectURL(file)} alt="New" />
                      <Text>{file.name}</Text>
                    </BlockStack>
                  ) : activeId && styles.find((x) => x.id === activeId)?.image ? (
                    <BlockStack alignment="center">
                      <Thumbnail
                        size="large"
                        source={styles.find((x) => x.id === activeId)?.image || ""}
                        alt="Current"
                      />
                      <Text>Current Image</Text>
                    </BlockStack>
                  ) : (
                    <DropZone.FileUpload actionHint="Accepts .jpg, .png" />
                  )}
                </DropZone>
              </BlockStack>
            </FormLayout>
          </Modal.Section>
        </Modal>

        {/* DELETE CONFIRM MODAL */}
        {deleteModalOpen && (
          <Modal
            open={deleteModalOpen}
            onClose={() => setDeleteModalOpen(false)}
            title="Delete Door Style"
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