import { json } from "@remix-run/node";
import { useLoaderData, useFetcher } from "@remix-run/react";
import { useState, useEffect } from "react";
import {
  Page,
  Layout,
  Card,
  Text,
  Badge,
  BlockStack,
  InlineStack,
  InlineGrid,
  Box,
  IndexTable,
  Icon,
  Select,
  Button,
  TextField,
  Divider,
  Thumbnail,
  Tooltip,
  Bleed
} from "@shopify/polaris";
import {
  DeliveryIcon,
  ArrowRightIcon,
  NoteIcon,
  ProductIcon,
  CalendarIcon,
  OrderIcon
} from "@shopify/polaris-icons";
import db from "../db.server";
import { authenticate } from "../shopify.server";

// --- Constants ---
const ORDER_STATUS_OPTIONS = [
  { label: "Pending", value: "PENDING" },
  { label: "Confirmed", value: "CONFIRMED" },
  { label: "Processing", value: "PROCESSING" },
  { label: "Production", value: "PRODUCTION" },
  { label: "Ready for Dispatch", value: "READY_FOR_DISPATCH" },
  { label: "Dispatched", value: "DISPATCHED" },
  { label: "Delivered", value: "DELIVERED" },
  { label: "Cancelled", value: "CANCELLED" },
];

const PRODUCTION_STEPS = [
  { label: "Not Started", value: "NOT_STARTED" },
  { label: "Awaiting Approval", value: "AWAITING_APPROVAL" },
  { label: "Approved", value: "APPROVED" },
  { label: "Cutting", value: "CUTTING" },
  { label: "Assembly", value: "ASSEMBLY" },
  { label: "Finishing", value: "FINISHING" },
  { label: "Quality Check", value: "QUALITY_CHECK" },
  { label: "Completed", value: "COMPLETED" },
];

// --- Helper: Status Badge Color ---
const getStatusBadge = (status) => {
  const statusMap = {
    PENDING: "attention",
    CONFIRMED: "info",
    PROCESSING: "info",
    PRODUCTION: "warning",
    READY_FOR_DISPATCH: "success",
    DISPATCHED: "success",
    DELIVERED: "success",
    CANCELLED: "critical",
  };
  // Handle Production Status Colors
  const prodMap = {
    NOT_STARTED: "new",
    COMPLETED: "success",
    QUALITY_CHECK: "attention",
  };

  const tone = statusMap[status] || prodMap[status] || "new";
  return <Badge tone={tone}>{status.replace(/_/g, " ")}</Badge>;
};

// --- Loader ---
export const loader = async ({ request, params }) => {
  await authenticate.admin(request);
  const orderId = Number(params.id);

  if (isNaN(orderId)) throw new Response("Invalid ID", { status: 400 });

  const order = await db.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      quotation: { select: { id: true, name: true } }, // Link to quote
      statusLogs: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return json({ order });
};

// --- Action ---
export const action = async ({ request, params }) => {
  const { admin } = await authenticate.admin(request);
  const orderId = Number(params.id);
  const formData = await request.formData();
  
  const intent = formData.get("intent");
  
  if (intent === "updateOrderStatus") {
    const newValue = formData.get("value");
    await db.order.update({
      where: { id: orderId },
      data: { status: newValue },
    });
    return json({ success: true });
  } 
  
  if (intent === "updateProductionStatus") {
    const newValue = formData.get("value");
    const note = formData.get("note");
    const dateRaw = formData.get("lastDateofBooking"); // Get Date from form
    
    const currentOrder = await db.order.findUnique({ where: { id: orderId } });

    // Prepare update object
    const updateData = { productionstatus: newValue };

    // If date is provided (only when completing), add it to update object
    if (dateRaw) {
        updateData.lastDateofBooking = new Date(dateRaw);
    }

    await db.$transaction([
      db.order.update({
        where: { id: orderId },
        data: updateData,
      }),
      db.productionStatusLog.create({
        data: {
          orderId: orderId,
          fromStatus: currentOrder.productionstatus,
          toStatus: newValue,
          changedBy: "Admin", // In a real app, use session.user.name
          note: note || null,
        }
      })
    ]);
    return json({ success: true });
  }

  return json({ error: "Invalid intent" }, { status: 400 });
};

// --- Main Component ---
export default function OrderDetails() {
  const { order } = useLoaderData();
  const fetcher = useFetcher();
  const isSubmitting = fetcher.state !== "idle";

  // Helper to format date for Input (YYYY-MM-DD)
  const formatDateForInput = (isoString) => {
    if (!isoString) return "";
    return new Date(isoString).toISOString().split('T')[0];
  };

  // --- State for Production Update Block ---
  const [draftProdStatus, setDraftProdStatus] = useState(order.productionstatus);
  const [draftNote, setDraftNote] = useState("");
  const [draftBookingDate, setDraftBookingDate] = useState(formatDateForInput(order.lastDateofBooking));

  // Sync state if external order data changes
  useEffect(() => {
    setDraftProdStatus(order.productionstatus);
    setDraftNote(""); 
    setDraftBookingDate(formatDateForInput(order.lastDateofBooking));
  }, [order.productionstatus, order.lastDateofBooking]);

  // --- Handlers ---
  const handleOrderStatusChange = (value) => {
    fetcher.submit({ intent: "updateOrderStatus", value }, { method: "post" });
  };

  const handleProductionUpdate = () => {
    const payload = {
        intent: "updateProductionStatus",
        value: draftProdStatus,
        note: draftNote
    };

    // If status is completed, attach the date
    if (draftProdStatus === "COMPLETED" && draftBookingDate) {
        payload.lastDateofBooking = draftBookingDate;
    }

    fetcher.submit(payload, { method: "post" });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(amount || 0);
  };

  const optimisticOrderStatus = fetcher.formData?.get("intent") === "updateOrderStatus" 
    ? fetcher.formData.get("value") 
    : order.status;

  // --- Render Helpers for Line Items ---
  const renderItemDetails = (item) => {
    // Parse JSON fields safely
    const dims = typeof item.dimensions === 'string' ? JSON.parse(item.dimensions) : item.dimensions || {};
    const options = typeof item.selectedOptions === 'string' ? JSON.parse(item.selectedOptions) : item.selectedOptions || {};

    const hasConfig = item.doorStyleName || item.colorName || item.finishName;
    const hasOptions = Object.keys(options).length > 0;

    return (
      <BlockStack gap="200">
        {/* Top: Product Name & SKU */}
        <BlockStack gap="050">
          <Text fontWeight="bold" variant="bodyMd">{item.productName}</Text>
          {item.sku && <Text variant="bodyXs" tone="subdued">SKU: {item.sku}</Text>}
        </BlockStack>

        {/* Middle: Configuration Details */}
        {hasConfig && (
          <Box 
            padding="200" 
            background="bg-surface-secondary" 
            borderRadius="100"
          >
            <BlockStack gap="100">
              <Text variant="bodyXs" fontWeight="semibold" tone="subdued">CONFIGURATION</Text>
              <InlineGrid columns={2} gap="200">
                {item.doorStyleName && (
                   <Text variant="bodySm">Door: <Text as="span" fontWeight="medium">{item.doorStyleName}</Text></Text>
                )}
                {item.colorName && (
                   <Text variant="bodySm">Color: <Text as="span" fontWeight="medium">{item.colorName}</Text></Text>
                )}
                {item.finishName && (
                   <Text variant="bodySm">Finish: <Text as="span" fontWeight="medium">{item.finishName}</Text></Text>
                )}
              </InlineGrid>
            </BlockStack>
          </Box>
        )}

        {/* Bottom: Custom Options & Dimensions */}
        <InlineStack gap="400" wrap={false}>
          {hasOptions && (
            <BlockStack gap="050">
              <Text variant="bodyXs" tone="subdued">OPTIONS</Text>
              <BlockStack gap="0">
                {Object.entries(options).map(([key, value]) => (
                  <Text key={key} variant="bodySm">
                    {key}: {value}
                  </Text>
                ))}
              </BlockStack>
            </BlockStack>
          )}
        </InlineStack>
      </BlockStack>
    );
  };

  return (
    <Page
      fullWidth
      backAction={{ content: "Orders", url: "/app/orders" }}
      title={`Order ${order.orderNumber}`}
      titleMetadata={getStatusBadge(optimisticOrderStatus)}
      subtitle={`Placed on ${new Date(order.createdAt).toLocaleDateString()} at ${new Date(order.createdAt).toLocaleTimeString()}`}
      primaryAction={{ content: "Print Order", onAction: () => window.print() }}
    >
      <Layout>
        {/* --- MAIN COLUMN (Left) --- */}
        <Layout.Section>
          <BlockStack gap="500">
            
            {/* 1. Order Items (Enhanced UI) */}
            <Card padding="0">
              <Box padding="400">
                <Text variant="headingSm">Items ({order.items.length})</Text>
              </Box>
              <IndexTable
                resourceName={{ singular: "item", plural: "items" }}
                itemCount={order.items.length}
                headings={[
                  { title: "Product Details" },
                  { title: "Qty", alignment: "end" },
                  { title: "Total", alignment: "end" },
                ]}
                selectable={false}
              >
                {order.items.map((item, index) => (
                  <IndexTable.Row id={item.id} key={item.id} position={index}>
                    {/* Main Content Cell */}
                    <IndexTable.Cell>
                      <InlineStack gap="400" wrap={false} blockAlign="start">
                        {/* Thumbnail Placeholder */}
                        <Box 
                          background="bg-fill-tertiary" 
                          minWidth="60px" 
                          minHeight="60px" 
                          borderRadius="100" 
                          padding="300"
                        >
                           <Icon source={ProductIcon} tone="subdued" />
                        </Box>
                        {renderItemDetails(item)}
                      </InlineStack>
                    </IndexTable.Cell>

                    {/* Quantity Cell */}
                    <IndexTable.Cell>
                        <Text alignment="end" fontWeight="medium">{item.quantity}</Text>
                    </IndexTable.Cell>

                    {/* Price Cell */}
                    <IndexTable.Cell>
                      <BlockStack align="end">
                          <Text alignment="end" fontWeight="bold">{formatCurrency(item.totalPrice)}</Text>
                          <Text alignment="end" variant="bodyXs" tone="subdued">{formatCurrency(item.unitPrice)} ea</Text>
                      </BlockStack>
                    </IndexTable.Cell>
                  </IndexTable.Row>
                ))}
              </IndexTable>
              
              {/* Financial Summary Footer */}
              <Box padding="400" borderBlockStartWidth="025" borderColor="border-subdued">
                <BlockStack align="end" gap="200">
                    <InlineGrid columns="100px auto" gap="400">
                        <Text tone="subdued" alignment="end">Subtotal</Text>
                        <Text alignment="end">{formatCurrency(order.subtotal)}</Text>
                    </InlineGrid>
                    <InlineGrid columns="100px auto" gap="400">
                        <Text tone="subdued" alignment="end">Tax</Text>
                        <Text alignment="end">{formatCurrency(order.tax)}</Text>
                    </InlineGrid>
                    {order.discount > 0 && (
                      <InlineGrid columns="100px auto" gap="400">
                        <Text tone="subdued" alignment="end">Discount</Text>
                        <Text alignment="end">- {formatCurrency(order.discount)}</Text>
                      </InlineGrid>
                    )}
                    <Divider />
                    <InlineGrid columns="100px auto" gap="400">
                        <Text fontWeight="bold" variant="headingMd" alignment="end">Total</Text>
                        <Text fontWeight="bold" variant="headingMd" alignment="end">{formatCurrency(order.total)}</Text>
                    </InlineGrid>
                </BlockStack>
              </Box>
            </Card>

            {/* 2. LOGISTICS & PRODUCTION BLOCK */}
            {/* Logic: If Booking Exists -> Show Booking Info. Else -> Show Production Control */}
            
            {order.bookingId ? (
                // --- CASE A: BOOKING EXISTS (Hide Production Control) ---
                <Card>
                    <BlockStack gap="400">
                        <InlineStack align="space-between" blockAlign="center">
                            <InlineStack gap="200">
                                <Icon source={DeliveryIcon} tone="base"/>
                                <Text variant="headingSm">Logistics</Text>
                            </InlineStack>
                            <Badge tone="success" progress="complete">Booking Confirmed</Badge>
                        </InlineStack>
                        
                        <Box 
                            padding="400" 
                            background="bg-surface-secondary" 
                            borderRadius="200"
                            borderColor="border"
                            borderWidth="025"
                        >
                             <BlockStack gap="300">
                                <Text variant="bodyMd">
                                    Booking has been created for this order. Production controls are now locked.
                                </Text>
                                <InlineStack>
                                    <Button 
                                        variant="primary" 
                                        url={`/app/booking/${order.bookingId}`}
                                        icon={DeliveryIcon}
                                    >
                                        View Booking Details
                                    </Button>
                                </InlineStack>
                             </BlockStack>
                        </Box>
                    </BlockStack>
                </Card>
            ) : (
                // --- CASE B: NO BOOKING (Show Production Control if status is PRODUCTION) ---
                optimisticOrderStatus === "PRODUCTION" && (
                  <Card>
                    <BlockStack gap="400">
                      <InlineStack align="space-between" blockAlign="center">
                        <InlineStack gap="200">
                          <Icon source={DeliveryIcon} tone="base"/>
                          <Text variant="headingSm">Production Control</Text>
                        </InlineStack>
                        {getStatusBadge(order.productionstatus)}
                      </InlineStack>
                      
                      <Box 
                        background="bg-surface-secondary" 
                        padding="400" 
                        borderRadius="200"
                        borderColor="border"
                        borderWidth="025"
                      >
                          <BlockStack gap="400">
                             <InlineGrid columns={["1fr", "auto"]} gap="400" alignItems="end">
                                <InlineGrid columns={["oneHalf", "oneHalf"]} gap="300">
                                  <Select
                                    label="Current Stage"
                                    options={PRODUCTION_STEPS}
                                    onChange={setDraftProdStatus}
                                    value={draftProdStatus}
                                    disabled={isSubmitting}
                                  />
                                  <TextField
                                    label="Log Note"
                                    value={draftNote}
                                    onChange={setDraftNote}
                                    placeholder="e.g. Cut list generated"
                                    autoComplete="off"
                                    disabled={isSubmitting}
                                  />
                                </InlineGrid>
                                
                                {/* Only show the standard Update button if status is NOT completed */}
                                {draftProdStatus !== "COMPLETED" && (
                                    <Button 
                                      variant="primary" 
                                      onClick={handleProductionUpdate} 
                                      loading={isSubmitting}
                                      disabled={draftProdStatus === order.productionstatus && !draftNote}
                                    >
                                      Update Stage
                                    </Button>
                                )}
                              </InlineGrid>

                              {/* NEW: Date Input appears when Completed is selected */}
                              {draftProdStatus === "COMPLETED" && (
                                  <Box 
                                    padding="300" 
                                    background="bg-surface" 
                                    borderRadius="100" 
                                    borderColor="border" 
                                    borderWidth="025"
                                  >
                                    <BlockStack gap="200">
                                      <Text variant="headingXs">Finalize Production</Text>
                                      <InlineGrid columns={["oneThird", "auto"]} gap="400" alignItems="end">
                                        <TextField
                                            label="Last Date of Booking"
                                            type="date"
                                            value={draftBookingDate}
                                            onChange={setDraftBookingDate}
                                            helpText="Deadline for logistics booking"
                                            autoComplete="off"
                                            required
                                        />
                                        <Button 
                                            variant="primary" 
                                            onClick={handleProductionUpdate} 
                                            loading={isSubmitting}
                                            disabled={!draftBookingDate} // Cannot save completed without date
                                        >
                                            Complete & Save Date
                                        </Button>
                                      </InlineGrid>
                                    </BlockStack>
                                  </Box>
                              )}
                          </BlockStack>
                      </Box>

                      {/* Show Book Delivery Button only if Production is COMPLETED */}
                      {order.productionstatus === "COMPLETED" && (
                          <Box padding="300" background="bg-surface-success" borderRadius="200">
                            <InlineStack align="space-between" blockAlign="center">
                                <BlockStack gap="050">
                                    <Text tone="success" fontWeight="bold">Production complete. Ready for logistics.</Text>
                                    {order.lastDateofBooking && (
                                        <Text variant="bodyXs" tone="subdued">Booking Deadline: {new Date(order.lastDateofBooking).toLocaleDateString()}</Text>
                                    )}
                                </BlockStack>
                                <Button url={`/app/booking_new?orderId=${order.id}`}>Book Delivery</Button>
                            </InlineStack>
                          </Box>
                      )}
                    </BlockStack>
                  </Card>
                )
            )}

            {/* 3. Activity Timeline */}
            <div style={{marginBottom:'2%'}}>
              <Card>
                <BlockStack gap="400">
                  <Text variant="headingSm">Production Timeline</Text>
                  <Box>
                      {order.statusLogs.length === 0 ? (
                        <Text tone="subdued">No activity recorded.</Text>
                      ) : (
                        order.statusLogs.map((log, i) => (
                          <Box key={log.id} paddingBlockEnd="400">
                             <InlineStack gap="400" wrap={false}>
                               {/* Visual Dot/Line */}
                               <Box minWidth="20px">
                                   <Box 
                                      background="bg-fill-info" 
                                      maxWidth="10px" 
                                      minHeight="10px" 
                                      borderRadius="500"
                                      borderColor="border" 
                                    />
                               </Box>
                               
                               <BlockStack gap="100">
                                   <InlineStack gap="200" align="center">
                                      <Text fontWeight="bold">{log.toStatus.replace(/_/g, " ")}</Text>
                                      <Text tone="subdued" variant="bodyXs">• {new Date(log.createdAt).toLocaleString()}</Text>
                                   </InlineStack>
                                   <Text variant="bodySm" tone="subdued">
                                     Changed from {log.fromStatus.replace(/_/g, " ")} by {log.changedBy || "System"}
                                   </Text>
                                   {log.note && (
                                     <Box 
                                       padding="200" 
                                       background="bg-surface-secondary" 
                                       borderRadius="100" 
                                       width="100%"
                                     >
                                       <Text as="span" variant="bodySm">
                                         <Icon source={NoteIcon} tone="subdued"/> {log.note}
                                       </Text>
                                     </Box>
                                   )}
                               </BlockStack>
                             </InlineStack>
                          </Box>
                        ))
                      )}
                  </Box>
                </BlockStack>
              </Card>
            </div>
          </BlockStack>
        </Layout.Section>

        {/* --- SIDEBAR (Right) --- */}
        <Layout.Section variant="oneThird">
          <BlockStack gap="500">
            
            {/* Notes & Internal Status */}
            <Card>
              <BlockStack gap="400">
                <Text variant="headingSm">Internal Status</Text>
                <Select
                  label="Order Status"
                  options={ORDER_STATUS_OPTIONS}
                  value={optimisticOrderStatus}
                  onChange={handleOrderStatusChange}
                  disabled={isSubmitting}
                />
                {order.notes && (
                  <Box paddingBlockStart="200">
                    <Text variant="bodySm" fontWeight="bold">Notes:</Text>
                    <Text variant="bodySm" tone="subdued">{order.notes}</Text>
                  </Box>
                )}
              </BlockStack>
            </Card>

            {/* Customer Card */}
            <Card>
                <BlockStack gap="400">
                  <InlineStack align="space-between">
                    <Text variant="headingSm">Customer</Text>
                    {order.quotationId && (
                        <Button variant="plain" url={`/app/quote/${order.quotationId}`}>View Quotation</Button>
                    )}
                  </InlineStack>
                  
                  <BlockStack gap="100">
                      <Text fontWeight="bold" variant="bodyMd">{order.customerName}</Text>
                      {order.company && (
                         <InlineStack gap="200">
                            <Icon source={OrderIcon} tone="subdued"/>
                            <Text tone="subdued">{order.company}</Text>
                         </InlineStack>
                      )}
                  </BlockStack>

                  <Divider />

                  <BlockStack gap="200">
                      <Text variant="headingXs" tone="subdued">CONTACT INFO</Text>
                      <Text color="action" as="a" href={`mailto:${order.customerEmail}`}>{order.customerEmail}</Text>
                      {order.customerPhone && <Text>{order.customerPhone}</Text>}
                  </BlockStack>

                  <Divider />
                  
                  <BlockStack gap="200">
                      <Text variant="headingXs" tone="subdued">BILLING ADDRESS</Text>
                      {order.billingAddress ? (
                         <Text>
                            {order.billingAddress.address1}<br/>
                            {order.billingAddress.city}, {order.billingAddress.state} {order.billingAddress.zip}
                         </Text>
                      ) : <Text tone="subdued">No billing address</Text>}
                  </BlockStack>
                </BlockStack>
            </Card>

            {/* Dates / Metadata */}
            <Card>
                <BlockStack gap="200">
                  <Text variant="headingSm">Dates</Text>
                  <InlineStack gap="200">
                      <Icon source={CalendarIcon} tone="subdued"/>
                      <Text>Created: {new Date(order.createdAt).toLocaleDateString()}</Text>
                  </InlineStack>
                  <InlineStack gap="200">
                      <Icon source={CalendarIcon} tone="subdued"/>
                      <Text>Updated: {new Date(order.updatedAt).toLocaleDateString()}</Text>
                  </InlineStack>
                </BlockStack>
            </Card>
          </BlockStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}