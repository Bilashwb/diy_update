import { useState } from "react";
import { json } from "@remix-run/node";
import {
  useActionData,
  useLoaderData,
  useSubmit,
  useNavigation,
} from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  TextField,
  Button,
  BlockStack,
  Text,
  Banner,
  List,
  InlineGrid,
  Box,
  Divider,
  Toast,
  Frame,
} from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

/* ----------------------------------------------------
  Helpers
---------------------------------------------------- */

// Convert BigInt + Decimal → JSON safe
const sanitizeForJson = (obj) =>
  JSON.parse(
    JSON.stringify(obj, (_key, value) => {
      if (typeof value === "bigint") return value.toString();
      if (value?.constructor?.name === "Decimal") return Number(value);
      return value;
    })
  );

/* ----------------------------------------------------
  1. LOADER – Fetch product from DB
---------------------------------------------------- */
export const loader = async ({ request }) => {
  const url = new URL(request.url);
  const searchId = url.searchParams.get("searchId");

  if (!searchId) return json({ product: null });

  const productId = Number(searchId);
  if (isNaN(productId))
    return json({ product: null, error: "Invalid ID" });

  try {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        room: true,
        category: true,
        sub_category: true,

        components: true,

        productOptions: {
          include: { values: true },
        },

        doorStyles: {
          include: {
            doorStyle: {
              include: {
                colors: true,
                finishes: true,
              },
            },
          },
        },

        hardwareRequirements: {
          include: {
            hardwareType: true,
            options: {
              include: {
                brand: true,
                hardwareProduct: true,
              },
            },
          },
        },
      },
    });

    if (!product) {
      return json({ product: null, error: "Product not found" });
    }

    return json({
      product: sanitizeForJson(product),
      searchId,
    });
  } catch (err) {
    console.error(err);
    return json({ product: null, error: err.message });
  }
};

/* ----------------------------------------------------
  2. ACTION – Create Shopify product
---------------------------------------------------- */
export const action = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const raw = formData.get("dbData");

  if (!raw) {
    return json({
      status: "error",
      errors: [{ message: "No data provided" }],
    });
  }

  const dbData = sanitizeForJson(JSON.parse(raw));

  /* ---------- Door styles (pivot flatten) ---------- */
  const doorStyles = dbData.doorStyles.map((p) => ({
    id: p.doorStyle.id,
    name: p.doorStyle.name,
    description: p.doorStyle.description,
    price: p.doorStyle.price,
    thickness: p.doorStyle.thickness,
    weight: p.doorStyle.weight,
    image: p.image || p.doorStyle.image,
    colors: p.doorStyle.colors,
    finishes: p.doorStyle.finishes,
  }));

  /* ---------- Product options ---------- */
  const productOptions = dbData.productOptions.map((opt) => ({
    id: opt.id,
    internalName: opt.internalName,
    displayName: opt.displayName,
    optionType: opt.optionType,
    required: opt.required,
    displayStyle: opt.displayStyle,
    values: opt.values.map((v) => ({
      id: v.id,
      label: v.label,
      price: Number(v.price || 0),
    })),
  }));

  /* ---------- Hardware requirements ---------- */
  const hardwareRequirements = dbData.hardwareRequirements.map((req) => ({
    id: req.id,
    quantity: req.quantity,
    calcMethod: req.calcMethod,
    notes: req.notes,
    hardwareType: {
      id: req.hardwareType.id,
      name: req.hardwareType.name,
    },
    options: req.options.map((o) => ({
      brand: o.brand.name,
      product: o.hardwareProduct.name,
      price: o.hardwareProduct.price,
      model: o.hardwareProduct.model_number,
    })),
  }));

  /* ---------- Metafields ---------- */
  const metafields = [
    {
      namespace: "custom_data",
      key: "external_id",
      type: "single_line_text_field",
      value: String(dbData.id),
    },
    {
      namespace: "custom_data",
      key: "dimensions_config",
      type: "json",
      value: JSON.stringify(dbData.dimension || {}),
    },
    {
      namespace: "custom_data",
      key: "product_options",
      type: "json",
      value: JSON.stringify(productOptions),
    },
    {
      namespace: "custom_data",
      key: "door_styles",
      type: "json",
      value: JSON.stringify(doorStyles),
    },
    {
      namespace: "custom_data",
      key: "hardware_requirements",
      type: "json",
      value: JSON.stringify(hardwareRequirements),
    },
    {
      namespace: "custom_data",
      key: "components",
      type: "json",
      value: JSON.stringify(dbData.components),
    },
    {
      namespace: "custom_data",
      key: "assembly_pricing",
      type: "json",
      value: JSON.stringify({
        carcass_charge: dbData.carcass_charge,
        complete_assembly_charge: dbData.complete_assembly_charge,
        is_assembly_offered: dbData.assembly,
      }),
    },
  ];

  /* ---------- Tags ---------- */
  const tags = [
    dbData.room?.title && `Room_${dbData.room.title}`,
    dbData.category?.title && `Cat_${dbData.category.title}`,
    dbData.sub_category?.title && `Sub_${dbData.sub_category.title}`,
    "SyncedFromDB",
  ].filter(Boolean);

  const mutation = `
    mutation productCreate($input: ProductInput!) {
      productCreate(input: $input) {
        product {
          id
          title
          status
          onlineStorePreviewUrl
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  const variables = {
    input: {
      title: dbData.title,
      descriptionHtml: dbData.description?.replace(/\n/g, "<br>") || "",
      productType: dbData.cabinetType,
      status: "ACTIVE",
      tags,
      metafields,
    },
  };

  const response = await admin.graphql(mutation, { variables });
  const responseJson = await response.json();

  if (responseJson.data.productCreate.userErrors.length) {
    return json({
      status: "error",
      errors: responseJson.data.productCreate.userErrors,
    });
  }

  return json({
    status: "success",
    product: responseJson.data.productCreate.product,
  });
};

/* ----------------------------------------------------
  3. UI COMPONENT
---------------------------------------------------- */
export default function DbProductSync() {
  const { product, searchId, error } = useLoaderData() || {};
  const actionData = useActionData();
  const submit = useSubmit();
  const nav = useNavigation();

  const [inputId, setInputId] = useState(searchId || "");
  const [toastActive, setToastActive] = useState(false);

  const isLoading =
    nav.state === "submitting" || nav.state === "loading";

  const handleSearch = () => {
    submit({ searchId: inputId }, { method: "get" });
  };

  const handleCreate = () => {
    submit({ dbData: JSON.stringify(product) }, { method: "post" });
  };

  if (actionData?.status === "success" && !toastActive) {
    setToastActive(true);
  }

  return (
    <Frame>
      <Page title="Sync DB Product to Shopify">
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <Text variant="headingMd">Fetch Product</Text>
                <InlineGrid columns={["twoThirds", "auto"]} gap="400">
                  <TextField
                    label="Database Product ID"
                    type="number"
                    value={inputId}
                    onChange={setInputId}
                  />
                  <Button
                    variant="primary"
                    onClick={handleSearch}
                    loading={isLoading}
                  >
                    Fetch
                  </Button>
                </InlineGrid>
                {error && <Banner tone="critical">{error}</Banner>}
              </BlockStack>
            </Card>
          </Layout.Section>

          {product && (
            <Layout.Section>
              <Card>
                <BlockStack gap="400">
                  <Text variant="headingMd">{product.title}</Text>

                  <List>
                    <List.Item>
                      Options: {product.productOptions.length}
                    </List.Item>
                    <List.Item>
                      Door Styles: {product.doorStyles.length}
                    </List.Item>
                    <List.Item>
                      Hardware: {product.hardwareRequirements.length}
                    </List.Item>
                  </List>

                  {actionData?.status === "success" ? (
                    <Banner tone="success">
                      Shopify ID:{" "}
                      {actionData.product.id.split("/").pop()}
                    </Banner>
                  ) : (
                    <Button
                      variant="primary"
                      onClick={handleCreate}
                      loading={isLoading}
                    >
                      Create Shopify Product
                    </Button>
                  )}
                </BlockStack>
              </Card>
            </Layout.Section>
          )}
        </Layout>

        {toastActive && (
          <Toast
            content="Product created successfully"
            onDismiss={() => setToastActive(false)}
          />
        )}
      </Page>
    </Frame>
  );
}
