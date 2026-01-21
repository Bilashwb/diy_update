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
  Modal,
  TextContainer,
  Banner, // Import Banner
  Link,   // Import Link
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
} from '@shopify/polaris-icons';
import MessagesList from "../components/Quotes/MessagesList";
import Documents from "../components/Quotes/Documents";
import ManageQuoteItems from "../components/Quotes/ManageQuoteItems";

/* -------------------- STATUS -------------------- */

const STATUS_MAP = {
  Draft: 0,
  Sent: 1,
  Pending: 2,
  Approved: 3,
  Rejected: 4, 
};

const REVERSE_STATUS_MAP = {
  0: "0",
  1: "1",
  2: "2",
  3: "3",
  4: "4"
};

/* -------------------- LOADER -------------------- */
export const loader = async ({ request, params }) => {
  await authenticate.admin(request);

  const id = Number(params.id);
  if (Number.isNaN(id)) {
    throw new Response("Invalid quote id", { status: 400 });
  }

  const products = await db.product.findMany({
    include: {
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
    },
  });

  const quote = await db.quotations.findUnique({
    where: { id },
    include: { order: true } // This fetches the associated order
  });

  if (!quote) {
    throw new Response("Quote not found", { status: 404 });
  }

  return { quote, products };
};

/* -------------------- ACTION -------------------- */
export const action = async ({ request, params }) => {
  await authenticate.admin(request);

  try {
    const id = Number(params.id);
    const formData = await request.formData();
    const notes = formData.get("notes")?.toString();
    const expire_date = formData.get("expire_date");
    const statusValue = formData.get("status");
    
    const nextStatus = parseInt(statusValue); 

    const existingQuote = await db.quotations.findUnique({
      where: { id },
      select: { email_send: true },
    });

    await db.quotations.update({
      where: { id },
      data: {
        note: notes || null,
        expire_date: expire_date ? new Date(expire_date) : null,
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
  const { quote, products } = useLoaderData();
  const actionData = useActionData();
  const navigate = useNavigate();
  const submit = useSubmit();

  // Check if an order exists for this quote
  const hasOrder = !!quote.order;

  // Modal State
  const [showApproveModal, setShowApproveModal] = useState(false);

  const [formState, setFormState] = useState({
    name: quote.name ?? "",
    email: quote.email ?? "",
    phone: quote.phone ?? "",
    company: quote.company ?? "",
    abn: quote.abn ?? "",
    notes: quote.note ?? "",
    expire_date: quote.expire_date,
    validity: String(quote.validity ?? 30),
    status: REVERSE_STATUS_MAP[quote.status] ?? "0", 
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!actionData) return;

    if (actionData.status === "error") {
      setErrors(actionData.errors || {});
    }
  }, [actionData]);

  const handleChange = useCallback((value, field) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handleStatusChange = useCallback((value) => {
    if (value === "3") { 
      setFormState((prev) => ({ ...prev, status: value }));
      setShowApproveModal(true);
    } else {
      handleChange(value, "status");
    }
  }, [handleChange]);

  const handleConfirmConvert = () => {
    setShowApproveModal(false);
    navigate(`/app/order/new?quoteId=${quote.id}`);
  };

  const handleCancelConvert = () => {
    setShowApproveModal(false);
    setFormState((prev) => ({ 
      ...prev, 
      status: REVERSE_STATUS_MAP[quote.status] ?? "0" 
    }));
  };

  const statusOptions = [
    { label: "Draft", value: "0" },
    { label: "Sent", value: "1" },
    { label: "Pending", value: "2" },
    { label: "Approved", value: "3" },
    { label: "Rejected", value: "4" },
  ];

  const updateInfo = () => {
    const fd = new FormData();
    fd.append('expire_date', formState.expire_date);
    fd.append('notes', formState.notes);
    fd.append('status', formState.status);
    submit(fd, { method: "POST" });
  };

  // Define secondary actions (Delete) - Hide if order exists
  const secondaryActions = hasOrder ? [] : [
    {
      content: 'Delete Quotation',
      icon: DeleteIcon,
      destructive: true,
      // Add onAction handler here for delete logic usually
    }
  ];

  return (
    <Page
      secondaryActions={secondaryActions}
      fullWidth
      title={`Edit Quote #${quote.id}`}
      backAction={{ content: "Quotes", url: "/app/quotes" }}
    >
      {/* --- CONFIRMATION MODAL --- */}
      <Modal
        open={showApproveModal}
        onClose={handleCancelConvert}
        title="Approve Quote & Create Order"
        primaryAction={{
          content: 'Create Order',
          onAction: handleConfirmConvert,
        }}
        secondaryActions={[
          {
            content: 'Cancel',
            onAction: handleCancelConvert,
          },
        ]}
      >
        <Modal.Section>
          <TextContainer>
            <p>
              Are you sure you want to approve this quote? This will lock the quote status and redirect you to create a new order based on these details.
            </p>
          </TextContainer>
        </Modal.Section>
      </Modal>

      <Layout>
        {/* --- HAS ORDER BANNER --- */}
        {hasOrder && (
          <Layout.Section variant="fullWidth">
             <Banner
                title="Quotation already placed as Order"
                tone="info"
              >
                <p>
                  This quotation has been successfully converted. You can view the details here:{" "}
                  <Link url={`/app/orderinfo/${quote.order.id}`}>
                    View Order #{quote.order.id}
                  </Link>
                </p>
              </Banner>
          </Layout.Section>
        )}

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
                  disabled={hasOrder} // Disabled if order exists
                />

                <Select
                  label="Status"
                  name="status"
                  options={statusOptions}
                  value={formState.status}
                  error={errors.status}
                  // Disable if currently approved (3), user selected approved, OR has order
                  disabled={quote.status === 3 || formState.status === "3" || hasOrder} 
                  onChange={handleStatusChange} 
                />
              </FormLayout.Group>

              <TextField
                label="Internal notes"
                name="notes"
                multiline={3}
                value={formState.notes}
                onChange={(v) => handleChange(v, "notes")}
                helpText="Visible only to internal users"
                disabled={hasOrder} // Disabled if order exists
              />
            </FormLayout>

            <div style={{ marginTop: "1%", textAlign: "right" }}>
              <Button 
                onClick={updateInfo} 
                variant="primary"
                // Disable if approved OR has order
                disabled={quote.status === 3 || hasOrder}
              >
                Save changes
              </Button>
            </div>
          </Card>
        </Layout.Section>

        <Layout.Section>
          {/* Passed readOnly prop so you can handle disabling inside this component if needed */}
          <ManageQuoteItems 
            
            products={products} 
            quoteId={quote.id} 
            readOnly={hasOrder} 
          />
        </Layout.Section>
        
        <Layout.Section >
          <div style={{ marginBottom: '3%' }}>
            <InlineGrid columns={2} gap={"1000"}>
              <MessagesList  readOnly={hasOrder}  quoteId={quote.id} customer_email={quote.email} />
              <Documents  readOnly={hasOrder}  quoteId={quote.id} customer_email={quote.email} />
            </InlineGrid>
          </div>
        </Layout.Section>
      </Layout>
    </Page>
  );
}