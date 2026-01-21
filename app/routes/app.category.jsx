import { useEffect, useState, useCallback } from "react";
import { useActionData, useLoaderData, useSubmit, useNavigation } from "@remix-run/react";
import {
  Page,
  Layout,
  Text,
  Card,
  Button,
  BlockStack,
  InlineError,
  Spinner,
  TextField,
  Modal,
  FormLayout,
  Box,
  InlineStack,
  Badge,
  Thumbnail,
  Divider,
  Icon,
  Checkbox,
  Collapsible,
  DropZone,
  LegacyStack
} from "@shopify/polaris";
import {
  PlusIcon,
  EditIcon,
  DeleteIcon,
  ImageIcon,
  FolderIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ProductIcon
} from "@shopify/polaris-icons";
import { useAppBridge } from "@shopify/app-bridge-react";
// --- NODE IMPORTS ---
import fs from "node:fs";
import path from "node:path";
// --------------------
import { authenticate } from "../shopify.server";
import db from "../db.server";
import CategoryIntroduction from "../components/Category/CategoryIntroduction";

// --- LOADER ---
export const loader = async ({ request }) => {
  try {
    await authenticate.admin(request);

    const categories = await db.category.findMany({
      include: {
        subCategories: {
          where: { parent_id: null },
          include: {
            children: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return {
      status: "success",
      data: categories,
    };
  } catch (error) {
    return {
      status: "error",
      error: error.toString(),
    };
  }
};

// --- ACTION (MANUAL FILE SAVE) ---
export const action = async ({ request }) => {
  try {
    await authenticate.admin(request);

    // 1. Parse Standard FormData
    const formData = await request.formData();
    
    const intent = formData.get("intent");
    const id = formData.get("id");
    const title = formData.get("title");
    const description = formData.get("description");
    const isActive = formData.get("is_active") === "true";
    const file = formData.get("image"); // File object
    const existingImage = formData.get("existing_image");

    // 2. Handle File Save (User Requested Logic)
    let imagePath = existingImage;

    if (file && file instanceof File && file.size > 0) {
      // Define path
      const uploadsPath = path.resolve("./public/uploads");

      // Create directory if missing
      if (!fs.existsSync(uploadsPath)) {
        fs.mkdirSync(uploadsPath, { recursive: true });
      }

      // Generate unique name
      const timestamp = Date.now();
      const fileName = `${timestamp}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "")}`; // Sanitize filename
      const filePath = path.join(uploadsPath, fileName);

      // Convert to buffer and write synchronously
      const buffer = Buffer.from(await file.arrayBuffer());
      fs.writeFileSync(filePath, buffer);

      // Set the public URL path for the DB
      imagePath = `/uploads/${fileName}`;
    }

    // 3. Helper for Slug
    const makeSlug = (str) => str.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');
    let slug = formData.get("slug");
    if (!slug && title) slug = makeSlug(title);

    // --- DB OPERATIONS ---

    if (intent === "create_category") {
      await db.category.create({
        data: {
          title,
          slug,
          description,
          image: imagePath,
          is_active: isActive
        }
      });
    }

    else if (intent === "update_category") {
      await db.category.update({
        where: { id: parseInt(id) },
        data: {
          title,
          slug,
          description,
          image: imagePath,
          is_active: isActive
        }
      });
    }

    else if (intent === "delete_category") {
      // Optional: Add logic here to fs.unlinkSync the old file if you want to clean up
      await db.subCategory.deleteMany({ where: { category_id: parseInt(id) } });
      await db.category.delete({ where: { id: parseInt(id) } });
    }

    else if (intent === "create_subcategory") {
      const categoryId = parseInt(formData.get("category_id"));
      const parentId = formData.get("parent_id") ? parseInt(formData.get("parent_id")) : null;

      // Handle Child Slug Logic (Prepend parent slug)
      let finalSlug = slug;
      if (!formData.get("slug")) {
        const baseSlug = makeSlug(title);
        if (parentId) {
          const parentSub = await db.subCategory.findUnique({ where: { id: parentId } });
          finalSlug = parentSub ? `${parentSub.slug}-${baseSlug}` : baseSlug;
        } else {
          finalSlug = baseSlug;
        }
      }

      await db.subCategory.create({
        data: {
          title,
          slug: finalSlug,
          description,
          image: imagePath, // Subcategories can use the image logic too if inputs are added
          category_id: categoryId,
          parent_id: parentId,
          is_active: isActive
        }
      });
    }

    else if (intent === "update_subcategory") {
      await db.subCategory.update({
        where: { id: parseInt(id) },
        data: {
          title,
          slug,
          description,
          image: imagePath,
          is_active: isActive
        }
      });
    }

    else if (intent === "delete_subcategory") {
      await db.subCategory.delete({ where: { id: parseInt(id) } });
    }

    return { status: "success", data: "Operation successful" };
  } catch (error) {
    console.error("Action Error:", error);
    return { status: "error", error: error.toString() };
  }
};

// --- MAIN COMPONENT ---
export default function CategoriesPage() {
  try {
    const shopify = useAppBridge();
    const loaderData = useLoaderData();
    const actionData = useActionData();
    const submit = useSubmit();
    const nav = useNavigation();

    const [data, setData] = useState([]);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    const [expanded, setExpanded] = useState({});

    // Modal & Form State
    const [modalOpen, setModalOpen] = useState(false);
    const [modalType, setModalType] = useState("");
    const [modalMode, setModalMode] = useState("");

    const [formState, setFormState] = useState({
      id: "", title: "", slug: "", description: "", image: "", category_id: "", parent_id: "", is_active: true
    });

    const [file, setFile] = useState(null);

    const isSubmitting = nav.state === "submitting";

    useEffect(() => {
      setLoading(true);
      if (loaderData.status === "success") {
        setData(loaderData.data);
        setError(null);
      } else {
        setError(loaderData.error);
        setData([]);
      }
      setLoading(false);
    }, [loaderData]);

    useEffect(() => {
      if (actionData) {
        if (actionData.status === "success") {
          setModalOpen(false);
          shopify.toast.show("Saved successfully");
          setError(null);
        } else {
          setError(actionData.error);
          shopify.toast.show("Error saving data", { isError: true });
        }
      }
    }, [actionData, shopify]);

    // --- HANDLERS ---
    const handleToggle = (id) => {
      setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const handleModalClose = () => {
      setModalOpen(false);
      resetForm();
    };

    const resetForm = () => {
      setFormState({ id: "", title: "", slug: "", description: "", image: "", category_id: "", parent_id: "", is_active: true });
      setFile(null);
    };

    const handleDrop = useCallback((_droppedFiles, acceptedFiles, _rejectedFiles) => {
      setFile(acceptedFiles[0]);
    }, []);

    const openCreateCategory = () => {
      setModalType("category");
      setModalMode("create");
      setFormState({ id: "", title: "", slug: "", description: "", image: "", category_id: "", parent_id: "", is_active: true });
      setFile(null);
      setModalOpen(true);
    };

    const openEditCategory = (cat) => {
      setModalType("category");
      setModalMode("edit");
      setFormState({
        id: cat.id, title: cat.title, slug: cat.slug, description: cat.description || "", image: cat.image || "", is_active: Boolean(cat.is_active), category_id: "", parent_id: ""
      });
      setFile(null);
      setModalOpen(true);
    };

    const openCreateSubCategory = (catId, parentId = null) => {
      setModalType("subcategory");
      setModalMode("create");
      setFormState({
        id: "", title: "", slug: "", description: "", image: "", category_id: catId, parent_id: parentId, is_active: true
      });
      setFile(null);
      setModalOpen(true);
    };

    const openEditSubCategory = (sub) => {
      setModalType("subcategory");
      setModalMode("edit");
      setFormState({
        id: sub.id, title: sub.title, slug: sub.slug, description: sub.description || "", image: sub.image || "", is_active: Boolean(sub.is_active), category_id: sub.category_id, parent_id: sub.parent_id
      });
      setFile(null);
      setModalOpen(true);
    };

    const handleDelete = (id, type) => {
      const intent = type === 'category' ? 'delete_category' : 'delete_subcategory';
      if (confirm("Are you sure? This action cannot be undone.")) {
        const formData = new FormData();
        formData.append("intent", intent);
        formData.append("id", id);
        submit(formData, { method: "POST" });
      }
    };

    const handleSave = () => {
      const intent = `${modalMode}_${modalType}`;

      const formData = new FormData();
      formData.append("intent", intent);
      formData.append("id", formState.id);
      formData.append("title", formState.title);
      if (formState.slug) formData.append("slug", formState.slug);
      formData.append("description", formState.description);
      formData.append("is_active", formState.is_active);
      formData.append("category_id", formState.category_id);
      if (formState.parent_id) formData.append("parent_id", formState.parent_id);

      // Handle File
      if (file) {
        formData.append("image", file);
      }
      // Send existing path as fallback
      formData.append("existing_image", formState.image);

      submit(formData, { method: "POST", encType: "multipart/form-data" });
    };

    // --- RENDER HELPERS ---

    const renderSubCategories = (subCategories, level = 0) => {
      if (!subCategories || subCategories.length === 0) return null;

      return (
        <Box paddingInlineStart={level === 0 ? "400" : "800"} paddingBlockStart="200">
          <BlockStack gap="200">
            {subCategories.map((sub) => {
              const subKey = `sub-${sub.id}`;
              const hasChildren = sub.children && sub.children.length > 0;
              const isOpen = expanded[subKey];

              // --- ICON LOGIC: Level > 0 means Child of Child (Leaf) ---
              const DisplayIcon = level > 0 ? ProductIcon : FolderIcon;

              return (
                <Box key={sub.id} background="bg-surface-secondary" padding="300" borderRadius="200" borderWidth="0165" borderColor="border">
                  <BlockStack gap="200">
                    <InlineStack align="space-between" blockAlign="center">
                      <InlineStack gap="300" blockAlign="center">
                        {hasChildren && (
                          <Button variant="plain" icon={isOpen ? ChevronUpIcon : ChevronDownIcon} onClick={() => handleToggle(subKey)} />
                        )}
                        {!hasChildren && <Box minWidth="20px" />}

                        {sub.image ? (
                          <Thumbnail source={sub.image} alt={sub.title} size="extraSmall" />
                        ) : <Icon source={DisplayIcon} tone={level > 0 ? "base" : "subdued"} />}

                        <BlockStack gap="050">
                          <InlineStack gap="200" blockAlign="center">
                            <Text variant="bodyMd" fontWeight="semibold">{sub.title}</Text>
                            {!sub.is_active && <Badge tone="attention" size="small">Inactive</Badge>}
                          </InlineStack>
                          <Text variant="bodySm" tone="subdued">/{sub.slug}</Text>
                        </BlockStack>
                      </InlineStack>

                      <InlineStack gap="200">
                        {/* Only show Add button if it is a Level 0 subcategory */}
                        {level === 0 && (
                          <Button size="micro" icon={PlusIcon} onClick={(e) => { e.stopPropagation(); openCreateSubCategory(sub.category_id, sub.id); }}></Button>
                        )}
                        <Button size="micro" icon={EditIcon} onClick={(e) => { e.stopPropagation(); openEditSubCategory(sub); }}></Button>
                        <Button size="micro" tone="critical" icon={DeleteIcon} onClick={(e) => { e.stopPropagation(); handleDelete(sub.id, 'subcategory'); }} />
                      </InlineStack>
                    </InlineStack>

                    {hasChildren && (
                      <Collapsible open={isOpen} id={`collapse-${subKey}`} transition={{ duration: '150ms', timingFunction: 'ease-in-out' }}>
                        <Box paddingBlockStart="300">
                          <Divider />
                          {renderSubCategories(sub.children, level + 1)}
                        </Box>
                      </Collapsible>
                    )}
                  </BlockStack>
                </Box>
              );
            })}
          </BlockStack>
        </Box>
      );
    };

    if (loading && !data.length) return <Page fullWidth><Layout><Layout.Section><Card><Spinner /></Card></Layout.Section></Layout></Page>;
    if (error) return <Page title="Error" fullWidth><Layout><Layout.Section><Card><InlineError message={error} /></Card></Layout.Section></Layout></Page>;

    return (
      <Page
        fullWidth
        backAction={{ url: "/app/configuration" }}
        title="Categories Management"
        primaryAction={<Button variant="primary" icon={PlusIcon} onClick={openCreateCategory}>Create Room</Button>}
      >
        <Layout>
          <Layout.Section>
            <CategoryIntroduction />
          </Layout.Section>

          <Layout.Section>
            <div style={{ marginBottom: '2%' }}>
              <BlockStack gap="400">
                {data && data.map((category) => {
                  const catKey = `cat-${category.id}`;
                  const isOpen = expanded[catKey];
                  const hasSubs = category.subCategories && category.subCategories.length > 0;

                  return (
                    <Card key={category.id}>
                      <BlockStack gap="400">
                        <InlineStack align="space-between" blockAlign="center">
                          <div style={{ cursor: hasSubs ? 'pointer' : 'default' }} onClick={() => hasSubs && handleToggle(catKey)}>
                            <InlineStack gap="400" blockAlign="center">
                              {hasSubs ? (<Icon source={isOpen ? ChevronUpIcon : ChevronDownIcon} tone="subdued" />) : <Box minWidth="20px" />}
                              {category.image ? (<Thumbnail source={category.image} alt={category.title} size="medium" />) : <Thumbnail source={ImageIcon} size="small" />}
                              <InlineStack gap="400">
                                <Text variant="headingMd" as="h3">{category.title}</Text>
                                <Badge tone={category.is_active ? "success" : "attention"}>{category.is_active ? "Active" : "Inactive"}</Badge>
                              </InlineStack>
                            </InlineStack>
                          </div>
                          <InlineStack gap="200">
                            <Button onClick={(e) => { e.stopPropagation(); openCreateSubCategory(category.id); }}>Add SubCategory</Button>
                            <Button icon={EditIcon} onClick={(e) => { e.stopPropagation(); openEditCategory(category); }} />
                            <Button icon={DeleteIcon} tone="critical" onClick={(e) => { e.stopPropagation(); handleDelete(category.id, 'category'); }} />
                          </InlineStack>
                        </InlineStack>
                        {hasSubs && (
                          <Collapsible open={isOpen} id={`collapse-${catKey}`} transition={{ duration: '300ms', timingFunction: 'ease-in-out' }}>
                            <Box paddingBlockStart="200"><Divider /><Box paddingBlockStart="300"><Text variant="headingSm" tone="subdued">Categories</Text>{renderSubCategories(category.subCategories)}</Box></Box>
                          </Collapsible>
                        )}
                      </BlockStack>
                    </Card>
                  );
                })}
                {(!data || data.length === 0) && <Card><Box padding="400"><Text alignment="center" tone="subdued">No categories found.</Text></Box></Card>}
              </BlockStack>
            </div>
          </Layout.Section>
        </Layout>

        <Modal
          open={modalOpen}
          onClose={handleModalClose}
          title={`${modalMode === 'create' ? 'Add' : 'Edit'} ${modalType === 'category' ? 'Room' : 'SubCategory'}`}
          primaryAction={{ content: 'Save', onAction: handleSave, loading: isSubmitting }}
          secondaryActions={[{ content: 'Cancel', onAction: handleModalClose }]}
        >
          <Modal.Section>
            <FormLayout>
              <Checkbox label="Active" checked={Boolean(formState.is_active)} onChange={(newChecked) => setFormState({ ...formState, is_active: newChecked })} />
              <TextField label="Title" value={formState.title} onChange={(v) => setFormState({ ...formState, title: v })} autoComplete="off" />

              {/* --- IMAGE UPLOAD LOGIC --- */}
              {modalType === 'category' ? (
                <Box>
                  <Text variant="bodyMd" as="p" style={{ marginBottom: '4px' }}>Room Image</Text>
                  <DropZone onDrop={handleDrop} allowMultiple={false} variableHeight>
                    {file ? (
                      <LegacyStack vertical>
                        <LegacyStack.Item>
                          <Thumbnail
                            size="large"
                            alt={file.name}
                            source={window.URL.createObjectURL(file)}
                          />
                        </LegacyStack.Item>
                        <LegacyStack.Item>
                          <Text variant="bodySm" as="p">{file.name} <Text tone="subdued" as="span">({Math.round(file.size / 1024)} KB)</Text></Text>
                        </LegacyStack.Item>
                      </LegacyStack>
                    ) : (
                      <DropZone.FileUpload actionHint="Accepts .jpg, .png" />
                    )}
                  </DropZone>
                  {!file && formState.image && (
                    <Box paddingBlockStart="200">
                      <Text tone="subdued">Current Image:</Text>
                      <Thumbnail source={formState.image} size="small" alt="current" />
                    </Box>
                  )}
                </Box>
              ) : (
                <TextField
                  label="Image URL"
                  value={formState.image}
                  onChange={(v) => setFormState({ ...formState, image: v })}
                  autoComplete="off"
                  prefix={<ImageIcon />}
                  helpText="Enter an external URL or leave blank."
                />
              )}

              <TextField label="Description" value={formState.description} onChange={(v) => setFormState({ ...formState, description: v })} multiline={3} autoComplete="off" />
              {modalType === 'subcategory' && modalMode === 'create' && formState.parent_id && <Text tone="subdued" variant="bodySm">Slug auto-generated: parent-slug-title</Text>}
            </FormLayout>
          </Modal.Section>
        </Modal>
      </Page>
    );
  } catch (err) {
    console.error(err);
    return <Page title="Client Error"><Card><InlineError message={err?.message} /></Card></Page>;
  }
}