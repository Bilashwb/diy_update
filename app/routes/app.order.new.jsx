import { useState, useEffect } from "react";
import { json, redirect } from "@remix-run/node";
import {
  useLoaderData,
  useNavigate,
  useSubmit,
  useNavigation,
} from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  Text,
  TextField,
  Button,
  BlockStack,
  InlineStack,
  Divider,
  Banner,
  IndexTable,
  Box,
  Checkbox,
  FormLayout,
  ExceptionList,
} from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import db from "../db.server";
import { OrderFirstIcon, SaveIcon, UndoIcon, XIcon } from "@shopify/polaris-icons";

/* -------------------- LOADER -------------------- */
export const loader = async ({ request }) => {
  await authenticate.admin(request);
  const url = new URL(request.url);
  const quoteId = url.searchParams.get("quoteId");

  let prefilledData = null;

  if (quoteId) {
    const quote = await db.quotations.findUnique({
      where: { id: Number(quoteId) },
      include: { items: true },
    });
    if (quote) prefilledData = quote;
  }

  const lastOrder = await db.order.findFirst({ orderBy: { id: "desc" } });
  const nextId = (lastOrder?.id || 0) + 1;
  const suggestedOrderNumber = `ORD-${1000 + nextId}`;

  return json({ prefilledData, suggestedOrderNumber, quoteId });
};

/* -------------------- ACTION -------------------- */
export const action = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();

  const customerData = JSON.parse(formData.get("customer"));
  const itemsData = JSON.parse(formData.get("items"));
  const financialData = JSON.parse(formData.get("financials"));
  const settingsData = JSON.parse(formData.get("settings"));

  try {
    const newOrder = await db.$transaction(async (tx) => {
      // 1. Create Billing Address
      const billingAddr = await tx.address.create({
        data: {
          address1: customerData.billingAddress.address1,
          address2: customerData.billingAddress.address2,
          city: customerData.billingAddress.city,
          province: customerData.billingAddress.province,
          country: customerData.billingAddress.country,
          zip: customerData.billingAddress.zip,
        },
      });

      // 2. Create Shipping Address
      const shippingAddr = await tx.address.create({
        data: {
          address1: customerData.shippingAddress.address1,
          address2: customerData.shippingAddress.address2,
          city: customerData.shippingAddress.city,
          province: customerData.shippingAddress.province,
          country: customerData.shippingAddress.country,
          zip: customerData.shippingAddress.zip,
        },
      });

      // 3. Create the Order
      const order = await tx.order.create({
        data: {
          orderNumber: settingsData.orderNumber,
          quotationId: settingsData.quoteId ? Number(settingsData.quoteId) : null,
          customerName: customerData.name,
          customerEmail: customerData.email,
          customerPhone: customerData.phone,
          company: customerData.company,
          abn: customerData.abn,
          jobNumber: customerData.jobNumber,
          jobName: customerData.jobName,
          billingAddressId: billingAddr.id,
          shippingAddressId: shippingAddr.id,
          subtotal: Number(financialData.subtotal),
          tax: Number(financialData.tax),
          discount: Number(financialData.discount),
          total: Number(financialData.total),
          status: "PENDING",
          paymentStatus: "UNPAID",
          notes: settingsData.notes,
        },
      });

      // 4. Create Line Items
      if (itemsData.length > 0) {
        await tx.orderItem.createMany({
          data: itemsData.map((item) => ({
            orderId: order.id,
            productId: item.productId,
            productName: item.productName || "Custom Item",
            doorStyleName: item.doorStyleName,
            colorName: item.colorName,
            finishName: item.finishName,
            dimensions: item.dimensions || {},
            selectedOptions: item.selectedOptions || {},
            quantity: Number(item.quantity),
            unitPrice: Number(item.unitPrice),
            totalPrice: Number(item.totalPrice),
          })),
        });
      }

      return order;
    });

    return redirect(`/app/orderinfo/${newOrder.id}`);
  } catch (error) {
    console.error("Order Creation Error:", error);
    return json({ status: "error", message: error.message });
  }
};

/* -------------------- COMPONENT -------------------- */
export default function CreateOrder() {
  const { prefilledData, suggestedOrderNumber, quoteId } = useLoaderData();
  const navigate = useNavigate();
  const submit = useSubmit();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  const emptyAddress = {
    address1: "",
    address2: "",
    city: "",
    province: "",
    country: "",
    zip: "",
  };

  // --- State ---
  const [customer, setCustomer] = useState({
    name: prefilledData?.name || "",
    email: prefilledData?.email || "",
    phone: prefilledData?.phone || "",
    company: prefilledData?.company || "",
    abn: prefilledData?.abn || "",
    jobNumber: "",
    jobName: "",
    billingAddress: { ...emptyAddress },
    shippingAddress: { ...emptyAddress },
  });

  // Default to TRUE as requested
  const [sameAsBilling, setSameAsBilling] = useState(true);

  // Validation Error State
  const [errors, setErrors] = useState({});

  const [items, setItems] = useState([]);
  const [orderNumber, setOrderNumber] = useState(suggestedOrderNumber);
  const [notes, setNotes] = useState("");
  const [discount, setDiscount] = useState(0);

  // Initialize Items
  useEffect(() => {
    if (prefilledData?.items) {
      const mappedItems = prefilledData.items.map((item) => ({
        ...item,
        uiId: Math.random().toString(36).substr(2, 9),
      }));
      setItems(mappedItems);
    }
  }, [prefilledData]);

  // Sync Shipping with Billing on Mount if sameAsBilling is true
  useEffect(() => {
    if (sameAsBilling) {
      setCustomer((prev) => ({
        ...prev,
        shippingAddress: { ...prev.billingAddress },
      }));
    }
  }, [sameAsBilling]); // Run when toggle changes, but logic in handleAddressChange handles real-time typing

  const subtotal = items.reduce(
    (acc, item) => acc + item.quantity * item.unitPrice,
    0
  );
  const taxRate = 0.1;
  const tax = (subtotal - discount) * taxRate;
  const total = subtotal - discount + tax;

  const handleRemoveItem = (uiId) => {
    setItems((prev) => prev.filter((i) => i.uiId !== uiId));
  };

  const handleAddressChange = (type, field, value) => {
    setCustomer((prev) => {
      const updated = { ...prev };

      // Update the target address
      updated[type] = {
        ...updated[type],
        [field]: value,
      };

      // Sync if sameAsBilling is on
      if (type === "billingAddress" && sameAsBilling) {
        updated.shippingAddress = {
          ...updated.billingAddress,
          [field]: value,
        };
      }

      // Clear specific error when user types
      if (errors[`${type}_${field}`]) {
        setErrors(prev => ({ ...prev, [`${type}_${field}`]: null }));
      }

      return updated;
    });
  };

  const handleSameAsBillingToggle = (newChecked) => {
    setSameAsBilling(newChecked);
    if (newChecked) {
      setCustomer((prev) => ({
        ...prev,
        shippingAddress: { ...prev.billingAddress },
      }));
      // Clear shipping errors since we are hiding the form
      const newErrors = { ...errors };
      Object.keys(newErrors).forEach(key => {
        if (key.startsWith('shippingAddress')) delete newErrors[key];
      });
      setErrors(newErrors);
    }
  };

  // --- Validation Logic ---
  const validateForm = () => {
    const newErrors = {};
    let isValid = true;

    if (!customer.jobName.trim()) {
      newErrors.jobName = "Job Name is required";
      isValid = false;
    }
    if (!customer.jobNumber.trim()) {
      newErrors.jobNumber = "Job Number is required";
      isValid = false;
    }

    // Address Validator Helper
    const validateAddress = (type, data) => {
      if (!data.address1.trim()) newErrors[`${type}_address1`] = "Address Line 1 is required";
      if (!data.city.trim()) newErrors[`${type}_city`] = "City is required";
      if (!data.province.trim()) newErrors[`${type}_province`] = "State/Province is required";
      if (!data.zip.trim()) newErrors[`${type}_zip`] = "Zip Code is required";
      if (!data.country.trim()) newErrors[`${type}_country`] = "Country is required";
    };

    validateAddress('billingAddress', customer.billingAddress);

    if (!sameAsBilling) {
      validateAddress('shippingAddress', customer.shippingAddress);
    }

    if (Object.keys(newErrors).length > 0) isValid = false;

    setErrors(newErrors);
    return isValid;
  };

  const handleCreateOrder = () => {
    if (!validateForm()) {
      // Optional: Scroll to top or show a toast
      return;
    }

    const formData = new FormData();
    formData.append("customer", JSON.stringify(customer));

    const cleanItems = items.map(
      ({ uiId, id, quotationId, ...rest }) => rest
    );
    formData.append("items", JSON.stringify(cleanItems));

    formData.append(
      "financials",
      JSON.stringify({
        subtotal: subtotal.toFixed(2),
        tax: tax.toFixed(2),
        discount: discount,
        total: total.toFixed(2),
      })
    );

    formData.append(
      "settings",
      JSON.stringify({
        orderNumber,
        notes,
        quoteId: prefilledData?.id,
      })
    );

    submit(formData, { method: "POST" });
  };

  const resourceName = { singular: "item", plural: "items" };

  const rowMarkup = items.map((item, index) => (
    <IndexTable.Row id={item.uiId} key={item.uiId} position={index}>
      <IndexTable.Cell>
        <Text fontWeight="bold">{item.productName}</Text>
        <Text variant="bodySm" tone="subdued">
          {item.doorStyleName} {item.colorName ? ` - ${item.colorName}` : ""}
        </Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        {item.dimensions &&
          Object.entries(item.dimensions).map(([k, v]) => (
            <div key={k}>
              <Text variant="bodySm">
                {k}: {v}mm
              </Text>
            </div>
          ))}
      </IndexTable.Cell>
      <IndexTable.Cell>{item.quantity}</IndexTable.Cell>
      <IndexTable.Cell>${item.unitPrice?.toFixed(2)}</IndexTable.Cell>
      <IndexTable.Cell>
        ${(item.quantity * item.unitPrice).toFixed(2)}
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Button
          icon={XIcon}
          variant="plain"
          tone="critical"
          onClick={() => handleRemoveItem(item.uiId)}
        />
      </IndexTable.Cell>
    </IndexTable.Row>
  ));

  // --- Reusable Address Form ---
  const AddressForm = ({ title, addressData, type }) => (
    <Box paddingBlockStart="400">
      <Card>
        <BlockStack gap="400">
          <Text variant="headingMd">{title}</Text>
          <FormLayout>
            <FormLayout.Group>
              <TextField
                requiredIndicator
                label="Address Line 1"
                value={addressData.address1}
                onChange={(v) => handleAddressChange(type, "address1", v)}
                autoComplete="address-line1"
                error={errors[`${type}_address1`]}
              />
              <TextField
                label="Address Line 2"
                value={addressData.address2}
                onChange={(v) => handleAddressChange(type, "address2", v)}
                autoComplete="address-line2"
              />
            </FormLayout.Group>
            <FormLayout.Group>
              <TextField
                requiredIndicator
                label="City"
                value={addressData.city}
                onChange={(v) => handleAddressChange(type, "city", v)}
                autoComplete="address-level2"
                error={errors[`${type}_city`]}
              />
              <TextField
                requiredIndicator
                label="State/Province"
                value={addressData.province}
                onChange={(v) => handleAddressChange(type, "province", v)}
                autoComplete="address-level1"
                error={errors[`${type}_province`]}
              />
              <TextField
                requiredIndicator
                label="Post/Zip Code"
                value={addressData.zip}
                onChange={(v) => handleAddressChange(type, "zip", v)}
                autoComplete="postal-code"
                error={errors[`${type}_zip`]}
              />
              <TextField
                requiredIndicator
                label="Country"
                value={addressData.country}
                onChange={(v) => handleAddressChange(type, "country", v)}
                autoComplete="country-name"
                error={errors[`${type}_country`]}
              />
            </FormLayout.Group>
          </FormLayout>
        </BlockStack>
      </Card>
    </Box>
  );

  return (
    <Page
      fullWidth
      title="Create New Order"
      backAction={{ content: "Back to Quote", onAction: () => navigate(-1) }}
      primaryAction={{
        content: "Create Order",
        icon: SaveIcon,
        onAction: handleCreateOrder,
        loading: isSubmitting,
      }}
      secondaryActions={[
        {
          content: "Back To Quotation",
          url: `/app/quote/${quoteId}`,
          icon: UndoIcon
        }
      ]}

    >
      <Layout>
        {/* LEFT COLUMN: Order Info & Items */}
        <Layout.Section variant="oneHalf">
          <BlockStack>
            <BlockStack gap="400">
              <Card>
                <FormLayout>
                  <FormLayout.Group>
                    <TextField
                      label="Order Number"
                      value={orderNumber}
                      onChange={setOrderNumber}
                      autoComplete="off"
                    />
                    <TextField
                      requiredIndicator
                      label="Job Name"
                      value={customer.jobName}
                      onChange={(v) => {
                        setCustomer({ ...customer, jobName: v });
                        if (v) setErrors(prev => ({ ...prev, jobName: null }));
                      }}
                      autoComplete="off"
                      placeholder="e.g. Smith Kitchen Reno"
                      error={errors.jobName}
                    />
                    <TextField
                      requiredIndicator
                      label="Job Number"
                      value={customer.jobNumber}
                      onChange={(v) => {
                        setCustomer({ ...customer, jobNumber: v });
                        if (v) setErrors(prev => ({ ...prev, jobNumber: null }));
                      }}
                      autoComplete="off"
                      placeholder="e.g. J-2024-001"
                      error={errors.jobNumber}
                    />
                  </FormLayout.Group>
                </FormLayout>
              </Card>

              <Box paddingBlockStart="400">
                <Card padding="0">
                  <Box padding="400">
                    <Text variant="headingMd">Line Items</Text>
                  </Box>
                  {items.length > 0 ? (
                    <IndexTable
                      selectable={false}
                      resourceName={resourceName}
                      itemCount={items.length}
                      headings={[
                        { title: "Product" },
                        { title: "Dimensions" },
                        { title: "Qty" },
                        { title: "Unit Price" },
                        { title: "Total" },
                        { title: "" },
                      ]}
                    >
                      {rowMarkup}
                    </IndexTable>
                  ) : (
                    <Box padding="400">
                      <Banner tone="warning">No items in this order.</Banner>
                    </Box>
                  )}
                </Card>
              </Box>
            </BlockStack>

            <Box paddingBlockStart="400">
              <Card>
                <BlockStack gap="400">
                  <Text variant="headingMd">Payment Summary</Text>
                  <BlockStack gap="200">
                    <InlineStack align="space-between">
                      <Text>Subtotal</Text>
                      <Text>${subtotal.toFixed(2)}</Text>
                    </InlineStack>

                    <InlineStack align="space-between">
                      <Text>Discount</Text>
                      <div style={{ maxWidth: "80px" }}>
                        <TextField
                          type="number"
                          value={discount}
                          onChange={(v) => setDiscount(parseFloat(v) || 0)}
                          prefix="$"
                          align="right"
                          autoComplete="off"
                        />
                      </div>
                    </InlineStack>

                    <InlineStack align="space-between">
                      <Text>Tax (10%)</Text>
                      <Text>${tax.toFixed(2)}</Text>
                    </InlineStack>

                    <Divider />

                    <InlineStack align="space-between">
                      <Text fontWeight="bold" variant="headingMd">
                        Total
                      </Text>
                      <Text fontWeight="bold" variant="headingMd">
                        ${total.toFixed(2)}
                      </Text>
                    </InlineStack>
                  </BlockStack>
                </BlockStack>
              </Card>
            </Box>
            <div style={{ marginTop: "1%" }}>
              <Button
                variant="primary"
                icon={OrderFirstIcon}
                loading={isSubmitting}
                onClick={handleCreateOrder}
              >
                Create Order
              </Button>
            </div>
          </BlockStack>
        </Layout.Section>

        {/* RIGHT COLUMN: Customer & Financials */}
        <Layout.Section variant="oneThird">
          <div style={{ marginBottom: "2%" }}>
            <BlockStack gap={"200"}>
              <Box >
                <Card>
                  <TextField
                    label="Internal Notes"
                    value={notes}
                    onChange={setNotes}
                    multiline={3}
                    autoComplete="off"
                  />
                </Card>
              </Box>

              {/* --- MODIFIED: Read-Only Customer Info --- */}
              <Card>
                <BlockStack gap="400">
                  <Text variant="headingMd">Customer</Text>

                  <BlockStack gap="200">
                    <Box>
                      <Text variant="bodySm" tone="subdued">Full Name</Text>
                      <Text variant="bodyMd" fontWeight="semibold">{customer.name || "-"}</Text>
                    </Box>
                    <Box>
                      <Text variant="bodySm" tone="subdued">Email</Text>
                      <Text variant="bodyMd">{customer.email || "-"}</Text>
                    </Box>
                    <Box>
                      <Text variant="bodySm" tone="subdued">Phone</Text>
                      <Text variant="bodyMd">{customer.phone || "-"}</Text>
                    </Box>
                    <Box>
                      <Text variant="bodySm" tone="subdued">Company</Text>
                      <Text variant="bodyMd">{customer.company || "-"}</Text>
                    </Box>
                  </BlockStack>
                </BlockStack>
              </Card>

              {/* Billing Address - Always Visible */}
              <AddressForm
                title="Billing Address"
                addressData={customer.billingAddress}
                type="billingAddress"
              />

              {/* Checkbox for Same Address */}
              <Checkbox
                label="Shipping address same as billing"
                checked={sameAsBilling}
                onChange={handleSameAsBillingToggle}
              />

              {/* Shipping Address - Conditionally Rendered */}
              {!sameAsBilling && (
                <AddressForm
                  title="Shipping Address"
                  addressData={customer.shippingAddress}
                  type="shippingAddress"
                />
              )}
            </BlockStack>
          </div>
        </Layout.Section>
      </Layout>
    </Page>
  );
}