import { useState, useEffect, useCallback } from "react";
import {
  useLoaderData,
  useActionData,
  useNavigate,
  useSubmit,
} from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  Text,
  TextField,
  Select,
  Button,
  BlockStack,
  InlineStack,
  Box,
  FormLayout,

  Divider,

  InlineGrid,

} from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import db from "../db.server";
import {

  DeleteIcon,
  EmailIcon,
  HashtagIcon,
  HomeIcon,

  PersonIcon,
  PhoneIcon,
  PlusIcon,

} from '@shopify/polaris-icons';
import MessagesList from "../components/Quotes/MessagesList";
import Documents from "../components/Quotes/Documents";
/* -------------------- STATUS -------------------- */

const STATUS_MAP = {
  Draft: 0,
  Sent: 1,
};

const REVERSE_STATUS_MAP = {
  0: "Draft",
  1: "Sent",
};





/* -------------------- LOADER -------------------- */

export const loader = async ({ request, params }) => {
  await authenticate.admin(request);

  const id = Number(params.id);
  if (Number.isNaN(id)) {
    throw new Response("Invalid quote id", { status: 400 });
  }

  const products = await prisma.product.findMany({
  where: {
    status: "active",
  },
  include: {
    doorStyles: {
      include: {
        doorStyle: {
          where: {
            status: true,
          },
          include: {
            colors: {
              where: {
                status: true,
              },
            },
            finishes: {
              where: {
                status: true,
              },
            },
          },
        },
      },
    },
  },
});

  const quote = await db.quotations.findUnique({
    where: { id },
  });

  if (!quote) {
    throw new Response("Quote not found", { status: 404 });
  }

  return {quote,products};
};

/* -------------------- ACTION -------------------- */

export const action = async ({ request, params }) => {
  console.log("Action AA")
  await authenticate.admin(request);

  try {
    const id = Number(params.id);
    const formData = await request.formData();
    const notes = request.get("notes")?.toString();
    const expire_date = request.get("expire_date");
    const statusLabel = request.get("status");
    console.log(notes, expire_date, statusLabel)
    const existingQuote = await db.quotations.findUnique({
      where: { id },
      select: { email_send: true },
    });

    const nextStatus = STATUS_MAP[statusLabel];

    await db.quotations.update({
      where: { id },
      data: {

        note: notes || null,
        expire_date: expire_date,
        status: nextStatus,
        email_send:
          nextStatus === 1 && !existingQuote.email_send
            ? new Date()
            : existingQuote.email_send,
      },
    });

    return { status: "success" };
  } catch (error) {
    console.error(error);
    return {
      status: "error",
      errors: { form: "Failed to update quote" },
    };
  }
};

/* -------------------- COMPONENT -------------------- */

export default function EditQuote() {
  const {quote,products} = useLoaderData();
  const actionData = useActionData();
  const navigate = useNavigate();
  const submit = useSubmit();
  const [formState, setFormState] = useState({
    name: quote.name ?? "",
    email: quote.email ?? "",
    phone: quote.phone ?? "",
    company: quote.company ?? "",
    abn: quote.abn ?? "",
    notes: quote.note ?? "",
    expire_date: quote.expire_date,
    validity: String(quote.validity ?? 30),
    status: REVERSE_STATUS_MAP[quote.status] ?? "Draft",
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!actionData) return;

    if (actionData.status === "error") {
      setErrors(actionData.errors || {});
    }

    if (actionData.status === "success") {
      navigate("/app/quotes");
    }
  }, [actionData, navigate]);

  const handleChange = useCallback((value, field) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
  }, []);

  const statusOptions = [
    { label: "Draft", value: "0" },
    { label: "Sent", value: "1" },
    { label: "Pending", value: "2" },
    { label: "Rejected", value: "3" },
  ];

  const updateInfo = () => {
    const fd = new FormData();
    fd.append('expire_date', expire_date);
    fd.append('notes', notes);
    fd.append('status', status);
    submit(
      { data: fd },
      { method: "POST" }
    );
  }

  return (
    <Page
      secondaryActions={
        [
          {
            content: 'Delete Quotation',
            icon: DeleteIcon,
            destructive: true
          }
        ]
      }
      fullWidth
      title={`Edit Quote #${quote.id}`}
      backAction={{ content: "Quotes", url: "/app/quotes" }}
    >
      <Layout>
        <Layout.Section variant="oneThird">
          <Card>
            <BlockStack gap={"200"}>
              <InlineStack gap={"200"}> <Button variant="monochromePlain" icon={PersonIcon}></Button> <Text variant="headingMd">Customer Information</Text></InlineStack>
              <Divider />
              <BlockStack gap={"150"}>
                <InlineStack gap={"200"} align="start"> <Text fontWeight="bold"> {formState.name}</Text></InlineStack>
                <InlineStack gap={"200"} align="start"><Button variant="monochromePlain" icon={EmailIcon}></Button> <Text fontWeight="bold"> {formState.email}</Text></InlineStack>
                <InlineStack gap={"200"} align="start"><Button variant="monochromePlain" icon={PhoneIcon}></Button> <Text fontWeight="bold"> {formState.phone}</Text></InlineStack>
                <InlineStack gap={"200"} align="start"><Button variant="monochromePlain" icon={HomeIcon}></Button> <Text fontWeight="bold"> {formState.company}</Text></InlineStack>
                <InlineStack gap={"200"} align="start"><Button variant="monochromePlain" icon={HashtagIcon}></Button> <Text fontWeight="bold"> {formState.abn}</Text></InlineStack>
                {quote.email_send && (
                  <Text variant="bodySm" tone="subdued">
                    Email Sent on{" "}
                    {new Date(quote.email_send).toLocaleString()}
                  </Text>
                )}
              </BlockStack>
            </BlockStack>
          </Card>

        </Layout.Section>
        <Layout.Section variant="oneHalf">
          <Card>
            <FormLayout>
              <FormLayout.Group>
                <TextField
                  type="date"
                  label="Expire Date"
                  name="validity"
                  value={formState.expire_date?.slice(0, 10) || ""}
                  error={errors.expire_date}
                  onChange={(v) => handleChange(v, "expire_date")}
                />

                <Select
                  label="Status"
                  name="status"
                  options={statusOptions}
                  value={formState.status}
                  error={errors.status}
                  onChange={(v) => handleChange(v, "status")}
                />
              </FormLayout.Group>

              <TextField
                label="Internal notes"
                name="notes"
                multiline={3}
                value={formState.notes}
                onChange={(v) => handleChange(v, "notes")}
                helpText="Visible only to internal users"
              />
            </FormLayout>

            <div style={{ marginTop: "1%", textAlign: "right" }}>
              <Button onClick={updateInfo} variant="primary">Save changes</Button>
            </div>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <InlineStack align="space-between">
                <Text as="h2" variant="headingMd">Quote Items</Text>
                <Button variant="primary" icon={PlusIcon}>Add Item</Button>
              </InlineStack>

              {/* Empty State for Items */}
              <Box padding="1000" paddingBlockEnd="1600">
                <BlockStack inlineAlign="center">
                  <Text tone="subdued">No items added yet. Click "Add Item" to get started.</Text>
                </BlockStack>
              </Box>

              <Divider />

              {/* Totals Section */}
              <Box paddingBlockStart="200">
                <InlineStack align="end">
                  <div style={{ minWidth: '200px' }}>
                    <BlockStack gap="200">
                      <InlineStack align="space-between">
                        <Text>Subtotal:</Text>
                        <Text>$0.00</Text>
                      </InlineStack>
                      <InlineStack align="space-between">
                        <Text>GST (10%):</Text>
                        <Text>$0.00</Text>
                      </InlineStack>
                      <InlineStack align="space-between">
                        <Text fontWeight="bold">Total:</Text>
                        <Text fontWeight="bold">$0.00</Text>
                      </InlineStack>
                    </BlockStack>
                  </div>
                </InlineStack>
              </Box>
            </BlockStack>
          </Card>
        </Layout.Section>
        <Layout.Section >

          <div style={{ marginBottom: '3%' }}>
            <InlineGrid columns={2} gap={"1000"}>
              <MessagesList quoteId={quote.id} customer_email={quote.email} />
              <Documents quoteId={quote.id} customer_email={quote.email} />
            </InlineGrid>
          </div>
        </Layout.Section>

      </Layout>

    </Page>
  );
}
