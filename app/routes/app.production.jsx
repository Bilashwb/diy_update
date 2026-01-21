import { useState, useCallback, useEffect, useRef } from "react";
import { json } from "@remix-run/node";
import { useLoaderData, useFetcher, useSubmit, useSearchParams } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  Text,
  Badge,
  BlockStack,
  InlineStack,
  Grid,
  Box,
  Icon,
  Modal,
  Divider,
  Select,
  TextField,
  Button,
  FormLayout,
  Popover,
  DatePicker
} from "@shopify/polaris";
import {
  CircleChevronUpIcon,
  PersonIcon,
  LocationIcon,
  CreditCardIcon,
  EnvelopeIcon,
  CalendarIcon,
  FilterIcon,
  XIcon
} from "@shopify/polaris-icons";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

// --- CONFIGURATION ---
const STAGES_CONFIG = [
  { label: 'Not Started', value: 'NOT_STARTED', color: 'subdued' },
  { label: 'Awaiting Approval', value: 'AWAITING_APPROVAL', color: 'warning' },
  { label: 'Approved', value: 'APPROVED', color: 'info' },
  { label: 'Cutting', value: 'CUTTING', color: 'critical' },
  { label: 'Assembly', value: 'ASSEMBLY', color: 'critical' },
  { label: 'Finishing', value: 'FINISHING', color: 'magic' },
  { label: 'Quality Check', value: 'QUALITY_CHECK', color: 'attention' },
  { label: 'Completed', value: 'COMPLETED', color: 'success' },
];

// --- LOADER ---
export const loader = async ({ request }) => {
  await authenticate.admin(request);
  const url = new URL(request.url);
  
  // 1. Get Date Params
  const startDateParam = url.searchParams.get("startDate");
  const endDateParam = url.searchParams.get("endDate");

  const where = {};

  // 2. Apply Date Filter if present
  if (startDateParam && endDateParam) {
    const start = new Date(startDateParam);
    const end = new Date(endDateParam);
    // Set end date to end of that day to include orders made on that day
    end.setHours(23, 59, 59, 999);

    where.createdAt = {
      gte: start,
      lte: end,
    };
  }

  const orders = await prisma.order.findMany({
    where, // Apply filter here
    include: {
      items: true,
      shippingAddress: true,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  return json({ orders });
};

// --- ACTION (Handle Updates) ---
export const action = async ({ request }) => {
  const { session } = await authenticate.admin(request);
  const formData = await request.formData();

  const orderId = parseInt(formData.get("orderId"));
  const newStatus = formData.get("status");
  const note = formData.get("note");
  const lastDateofBookingRaw = formData.get("lastDateofBooking");

  if (!orderId || !newStatus) {
    return json({ status: "error", message: "Missing required fields" }, { status: 400 });
  }

  const currentOrder = await prisma.order.findUnique({
    where: { id: orderId },
    select: { productionstatus: true }
  });

  if (!currentOrder) return json({ status: "error", message: "Order not found" }, { status: 404 });
  if (currentOrder.productionstatus === newStatus) return json({ status: "success", message: "No change detected" });

  const updateData = { productionstatus: newStatus };

  if (newStatus === "COMPLETED" && lastDateofBookingRaw) {
    updateData.lastDateofBooking = new Date(lastDateofBookingRaw);
  }

  try {
    await prisma.$transaction([
      prisma.order.update({
        where: { id: orderId },
        data: updateData,
      }),
      prisma.productionStatusLog.create({
        data: {
          orderId: orderId,
          fromStatus: currentOrder.productionstatus,
          toStatus: newStatus,
          note: note ? String(note) : null,
          changedBy: "Admin",
        },
      }),
    ]);
    return json({ status: "success" });
  } catch (error) {
    return json({ status: "error", message: error.message }, { status: 500 });
  }
};

export default function ProductionBoard() {
  const { orders } = useLoaderData();
  const fetcher = useFetcher();
  const submit = useSubmit();
  const [searchParams] = useSearchParams();

  // --- STATE: Modal ---
  const [activeOrder, setActiveOrder] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState("");
  const [updateNote, setUpdateNote] = useState("");
  const [bookingDate, setBookingDate] = useState("");

  // --- STATE: Date Filter ---
  const [popoverActive, setPopoverActive] = useState(false);
  const [{ month, year }, setDate] = useState({
    month: new Date().getMonth(),
    year: new Date().getFullYear(),
  });
  
  // Initialize date range from URL or default to empty
  const [selectedDates, setSelectedDates] = useState({
    start: searchParams.get("startDate") ? new Date(searchParams.get("startDate")) : new Date(),
    end: searchParams.get("endDate") ? new Date(searchParams.get("endDate")) : new Date(),
  });

  const isFilterActive = !!searchParams.get("startDate");

  // --- HANDLERS: Modal ---
  const handleClose = useCallback(() => setActiveOrder(null), []);
  const handleOrderClick = useCallback((order) => {
    setActiveOrder(order);
    setSelectedStatus(order.productionstatus);
    setUpdateNote("");
    setBookingDate(new Date().toISOString().split('T')[0]);
  }, []);

  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data?.status === "success") {
        setActiveOrder(null);
        shopify.toast.show("Order updated successfully");
    }
  }, [fetcher.state, fetcher.data]);

  // --- HANDLERS: Filter ---
  const togglePopover = useCallback(() => setPopoverActive((active) => !active), []);
  
  const handleMonthChange = useCallback((month, year) => setDate({ month, year }), []);
  
  const handleDateSelection = useCallback(({ start, end }) => {
    setSelectedDates({ start, end });
  }, []);

  const applyDateFilter = () => {
    const params = new URLSearchParams(searchParams);
    params.set("startDate", selectedDates.start.toISOString());
    params.set("endDate", selectedDates.end.toISOString());
    submit(params); // Trigger loader
    setPopoverActive(false);
  };

  const clearDateFilter = () => {
    const params = new URLSearchParams(searchParams);
    params.delete("startDate");
    params.delete("endDate");
    setSelectedDates({ start: new Date(), end: new Date() }); // Reset local state
    submit(params); // Trigger loader
    setPopoverActive(false);
  };

  const handleUpdateStatus = () => {
    const formData = new FormData();
    formData.append("orderId", activeOrder.id);
    formData.append("status", selectedStatus);
    formData.append("note", updateNote);
    if (selectedStatus === "COMPLETED") {
        formData.append("lastDateofBooking", bookingDate);
    }
    fetcher.submit(formData, { method: "POST" });
  };

  // --- HELPERS ---
  const formatCurrency = (amount) => new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(amount || 0);
  
  const renderStatusDot = (colorTone) => {
    const colorMap = {
      subdued: '#6D7175', info: '#005BD3', warning: '#FFC96B',
      critical: '#DE3618', magic: '#9C6ADE', attention: '#FFC96B',
      success: '#108043', base: '#202223'
    };
    return (
      <div style={{ color: colorMap[colorTone] || colorMap.base }}>
        <Icon source={CircleChevronUpIcon} tone="inherit" />
      </div>
    );
  };

  const renderDimensions = (dims) => {
    if (!dims) return "";
    try {
      const d = typeof dims === 'string' ? JSON.parse(dims) : dims;
      if (d && d.width && d.height && d.depth) {
        return `${d.width}W x ${d.height}H x ${d.depth}D mm`;
      }
    } catch (e) { return ""; }
    return "";
  };

  const isUpdating = fetcher.state === "submitting";

  return (
    <Page fullWidth title="Production Board" subtitle="Manage production workflow" backAction={{url:'/app/operations'}}>
      <Layout>
        {/* --- FILTER SECTION --- */}
        <Layout.Section>
         
            <InlineStack align="start" blockAlign="center" gap="400">
              <Popover
                active={popoverActive}
                activator={
                  <Button 
                    onClick={togglePopover} 
                    icon={CalendarIcon} 
                    disclosure
                  >
                    {isFilterActive 
                      ? `${selectedDates.start.toLocaleDateString()} - ${selectedDates.end.toLocaleDateString()}` 
                      : "Filter by Date Range"
                    }
                  </Button>
                }
                onClose={togglePopover}
              >
                <div style={{ padding: '16px' }}>
                  <BlockStack gap="400">
                    <DatePicker
                      month={month}
                      year={year}
                      onChange={handleDateSelection}
                      onMonthChange={handleMonthChange}
                      selected={selectedDates}
                      allowRange
                    />
                    <InlineStack align="end" gap="200">
                      <Button onClick={togglePopover}>Cancel</Button>
                      <Button variant="primary" onClick={applyDateFilter}>Apply</Button>
                    </InlineStack>
                  </BlockStack>
                </div>
              </Popover>

              {isFilterActive && (
                <Button 
                  icon={XIcon} 
                  variant="plain" 
                  onClick={clearDateFilter}
                >
                  Clear Filter
                </Button>
              )}
            </InlineStack>
        
        </Layout.Section>

        <Layout.Section>
          <div style={{ marginBottom: '2%' }}>
            <Grid>
              {STAGES_CONFIG.map((stage) => {
                const ordersInStage = orders.filter(
                  order => order.productionstatus === stage.value
                );

                return (
                  <Grid.Cell key={stage.value} columnSpan={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }}>
                    <div style={{ height: '100%' }}>
                      <Card>
                        <BlockStack gap="400">
                          <InlineStack align="space-between">
                            <InlineStack gap="200" blockAlign="center">
                              {renderStatusDot(stage.color)}
                              <Text variant="bodyMd" fontWeight="semibold">{stage.label}</Text>
                            </InlineStack>
                            <Badge tone="subdued">{ordersInStage.length.toString()}</Badge>
                          </InlineStack>

                          <div style={{ minHeight: '100px' }}>
                            <BlockStack gap="300">
                              {ordersInStage.map((order) => (
                                <div 
                                  key={order.id} 
                                  onClick={() => handleOrderClick(order)}
                                  style={{ cursor: 'pointer' }}
                                >
                                  <Box 
                                    borderStyle="solid" borderWidth="025" borderColor="border" 
                                    borderRadius="200" padding="300"
                                  >
                                    <BlockStack gap="200">
                                      <InlineStack align="space-between">
                                        <Text variant="bodyMd" fontWeight="bold">
                                          {order.orderNumber}
                                        </Text>
                                        <Badge tone={order.paymentStatus === 'PAID' ? 'success' : 'attention'}>
                                          {order.paymentStatus}
                                        </Badge>
                                      </InlineStack>
                                      <Text variant="bodySm" tone="subdued">{order.customerName}</Text>
                                      <Text variant="bodyXs" tone="subdued">
                                        {new Date(order.createdAt).toLocaleDateString()}
                                      </Text>
                                    </BlockStack>
                                  </Box>
                                </div>
                              ))}
                              {ordersInStage.length === 0 && (
                                <Text variant="bodySm" tone="subdued" alignment="center">No orders</Text>
                              )}
                            </BlockStack>
                          </div>
                        </BlockStack>
                      </Card>
                    </div>
                  </Grid.Cell>
                );
              })}
            </Grid>
          </div>
        </Layout.Section>
      </Layout>

      {/* --- MODAL --- */}
      <Modal
        open={!!activeOrder}
        onClose={handleClose}
        title={activeOrder ? `Order: ${activeOrder.orderNumber}` : ''}
        size="large"
        primaryAction={{ content: 'Close', onAction: handleClose }}
      >
        <Modal.Section>
          <Button variant="plain" url={`/app/orderinfo/${activeOrder?.id}`}>View Order</Button>
          {activeOrder && (
            <BlockStack gap="500">
                
              {/* --- ACTION SECTION: Update Status --- */}
              <Card>
                <BlockStack gap="400">
                    <Text variant="headingSm">Update Production Status</Text>
                    <FormLayout>
                        <FormLayout.Group>
                            <Select
                                label="Status"
                                options={STAGES_CONFIG}
                                value={selectedStatus}
                                onChange={setSelectedStatus}
                            />
                             {selectedStatus === "COMPLETED" && (
                                <TextField
                                    label="Last Date of Booking"
                                    type="date"
                                    value={bookingDate}
                                    onChange={setBookingDate}
                                    autoComplete="off"
                                    helpText="When was this order fully booked out?"
                                />
                            )}
                        </FormLayout.Group>
                        <TextField
                            label="Change Log Note"
                            value={updateNote}
                            onChange={setUpdateNote}
                            placeholder="Reason for change or specific notes..."
                            autoComplete="off"
                            multiline={2}
                        />
                        <InlineStack align="end">
                            <Button 
                                variant="primary" 
                                onClick={handleUpdateStatus} 
                                loading={isUpdating}
                                disabled={selectedStatus === activeOrder.productionstatus && !updateNote}
                            >
                                Update Status
                            </Button>
                        </InlineStack>
                    </FormLayout>
                </BlockStack>
              </Card>

              <Divider />
              {/* Meta Data */}
              <InlineStack align="space-between" blockAlign="center">
                <Text tone="subdued">Created: {new Date(activeOrder.createdAt).toLocaleDateString()}</Text>
                <InlineStack gap="200">
                  <Badge tone="info">{activeOrder.productionstatus}</Badge>
                </InlineStack>
              </InlineStack>
              <Divider />

              {/* Details Grid */}
              <Grid>
                <Grid.Cell columnSpan={{ xs: 6, sm: 4, md: 4 }}>
                  <BlockStack gap="200">
                    <InlineStack gap="200" align="start">
                      <Icon source={PersonIcon} tone="base"/>
                      <Text variant="headingSm">Customer</Text>
                    </InlineStack>
                    <Box paddingInlineStart="800">
                      <BlockStack>
                        <Text variant="bodyMd" fontWeight="bold">{activeOrder.customerName}</Text>
                        <Text variant="bodySm" tone="subdued">{activeOrder.customerEmail}</Text>
                        <Text variant="bodySm" tone="subdued">{activeOrder.customerPhone || '-'}</Text>
                      </BlockStack>
                    </Box>
                  </BlockStack>
                </Grid.Cell>
                <Grid.Cell columnSpan={{ xs: 6, sm: 4, md: 4 }}>
                  <BlockStack gap="200">
                    <InlineStack gap="200" align="start">
                      <Icon source={LocationIcon} tone="base"/>
                      <Text variant="headingSm">Shipping</Text>
                    </InlineStack>
                    <Box paddingInlineStart="800">
                      {activeOrder.shippingAddress ? (
                        <BlockStack>
                          <Text variant="bodySm">{activeOrder.shippingAddress.address1}</Text>
                          <Text variant="bodySm">
                            {activeOrder.shippingAddress.city}, {activeOrder.shippingAddress.state} {activeOrder.shippingAddress.zip}
                          </Text>
                        </BlockStack>
                      ) : (
                        <Text variant="bodySm" tone="subdued">No shipping address</Text>
                      )}
                    </Box>
                  </BlockStack>
                </Grid.Cell>
                <Grid.Cell columnSpan={{ xs: 6, sm: 4, md: 4 }}>
                  <BlockStack gap="200">
                    <InlineStack gap="200" align="start">
                      <Icon source={CreditCardIcon} tone="base"/>
                      <Text variant="headingSm">Summary</Text>
                    </InlineStack>
                    <Box paddingInlineStart="800">
                      <BlockStack gap="100">
                        <InlineStack align="space-between">
                          <Text fontWeight="bold">Total</Text>
                          <Text fontWeight="bold">{formatCurrency(activeOrder.total)}</Text>
                        </InlineStack>
                      </BlockStack>
                    </Box>
                  </BlockStack>
                </Grid.Cell>
              </Grid>

              <Divider />

              {/* Order Items */}
              <BlockStack gap="400">
                <Text variant="headingMd">Order Items ({activeOrder.items?.length || 0})</Text>
                {activeOrder.items && activeOrder.items.map((item) => (
                  <Box 
                    key={item.id} 
                    padding="400" 
                    borderStyle="solid" borderWidth="025" borderColor="border-subdued" borderRadius="200"
                  >
                    <InlineStack align="space-between" blockAlign="start" wrap={false}>
                      <InlineStack gap="400" wrap={false}>
                        <div style={{ 
                          width: 50, height: 50, background: '#f1f1f1', 
                          display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '4px' 
                        }}>
                          <Icon source={EnvelopeIcon} tone="subdued"/>
                        </div>
                        <BlockStack>
                          <Text fontWeight="bold">{item.productName}</Text>
                          {(item.doorStyleName || item.finishName) && (
                              <Text variant="bodySm" tone="subdued">
                                  {item.doorStyleName} {item.finishName ? `/ ${item.finishName}` : ''}
                              </Text>
                          )}
                          <Text variant="bodySm" tone="subdued">
                            {renderDimensions(item.dimensions)}
                          </Text>
                        </BlockStack>
                      </InlineStack>
                      <div style={{ textAlign: 'right' }}>
                        <Text fontWeight="bold">{formatCurrency(item.totalPrice)}</Text>
                        <Text variant="bodySm" tone="subdued">Qty: {item.quantity}</Text>
                      </div>
                    </InlineStack>
                  </Box>
                ))}
              </BlockStack>
            </BlockStack>
          )}
        </Modal.Section>
      </Modal>
    </Page>
  );
}