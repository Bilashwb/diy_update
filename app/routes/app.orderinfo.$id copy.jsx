// // import { useState, useCallback } from "react";
// // import { json, redirect } from "@remix-run/node";
// // import {
// //   useLoaderData,
// //   useSubmit,
// //   useNavigate,
// //   useNavigation,
// // } from "@remix-run/react";
// // import {
// //   Page,
// //   Layout,
// //   Card,
// //   Text,
// //   Badge,
// //   BlockStack,
// //   InlineStack,
// //   Divider,
// //   IndexTable,
// //   Button,
// //   Select,
// //   Box,
// //   TextField,
// //   Modal,
// //   TextContainer,
// // } from "@shopify/polaris";
// // import {
// //   PrintIcon,
// //   DeleteIcon,
// //   ExternalIcon
// // } from "@shopify/polaris-icons";
// // import { authenticate } from "../shopify.server";
// // import db from "../db.server";

// // /* -------------------- CONSTANTS & HELPERS -------------------- */

// // const PRODUCTION_STEPS = [
// //   "NOT_STARTED",
// //   "AWAITING_APPROVAL",
// //   "APPROVED",
// //   "CUTTING",
// //   "ASSEMBLY",
// //   "FINISHING",
// //   "QUALITY_CHECK",
// //   "COMPLETED"
// // ];

// // const getStatusTone = (status) => {
// //   switch (status) {
// //     case "PENDING": return "attention";
// //     case "CONFIRMED": return "info";
// //     case "PROCESSING": return "info";
// //     case "PRODUCTION": return "warning";
// //     case "READY_FOR_DISPATCH": return "success";
// //     case "DISPATCHED": return "success";
// //     case "DELIVERED": return "success";
// //     case "CANCELLED": return "critical";
// //     default: return "new";
// //   }
// // };

// // /* -------------------- LOADER -------------------- */
// // export const loader = async ({ request, params }) => {
// //   await authenticate.admin(request);
// //   const orderId = Number(params.id);

// //   if (isNaN(orderId)) {
// //     throw new Response("Invalid Order ID", { status: 400 });
// //   }

// //   const order = await db.order.findUnique({
// //     where: { id: orderId },
// //     include: {
// //       items: true,
// //       quotation: {
// //         select: { id: true, name: true }
// //       },
// //       // --- NEW: Fetch Logs sorted by newest first ---
// //       statusLogs: { 
// //         orderBy: { createdAt: 'desc' } 
// //       } 
// //     },
// //   });

// //   if (!order) {
// //     throw new Response("Order not found", { status: 404 });
// //   }

// //   return json({ order });
// // };

// // /* -------------------- ACTION -------------------- */
// // export const action = async ({ request, params }) => {
// //   const { session } = await authenticate.admin(request);
// //   const orderId = Number(params.id);
// //   const formData = await request.formData();
// //   const intent = formData.get("intent");

// //   try {
// //     // 1. Update Standard Order Details
// //     if (intent === "update_order") {
// //       const status = formData.get("status");
// //       const paymentStatus = formData.get("paymentStatus");
// //       const notes = formData.get("notes");

// //       await db.order.update({
// //         where: { id: orderId },
// //         data: { status, paymentStatus, notes },
// //       });
// //       return json({ status: "success", message: "Order updated successfully" });
// //     }

// //     // 2. Update Production Status (With Log Note)
// //     if (intent === "update_production") {
// //       const newProductionStatus = formData.get("productionStatus");
// //       const logNote = formData.get("logNote");
      
// //       const currentOrder = await db.order.findUnique({ 
// //         where: { id: orderId },
// //         select: { productionStatus: true } 
// //       });

// //       const currentIndex = PRODUCTION_STEPS.indexOf(currentOrder.productionStatus);
// //       const newIndex = PRODUCTION_STEPS.indexOf(newProductionStatus);

// //       if (newIndex < currentIndex) {
// //         return json({ status: "error", message: "Cannot move production stage backwards." }, { status: 400 });
// //       }

// //       await db.$transaction(async (tx) => {
// //         // A. Update Order
// //         await tx.order.update({
// //           where: { id: orderId },
// //           data: { productionStatus: newProductionStatus },
// //         });

// //         // B. Create Log Entry
// //         await tx.productionStatusLog.create({
// //           data: {
// //             orderId: orderId,
// //             fromStatus: currentOrder.productionStatus,
// //             toStatus: newProductionStatus,
// //             changedBy: session?.shop || "Admin",
// //             note: logNote || "Stage updated via Admin UI" 
// //           }
// //         });
// //       });

// //       return json({ status: "success", message: "Production stage updated" });
// //     }

// //     // 3. Delete Order
// //     if (intent === "delete") {
// //       await db.order.delete({ where: { id: orderId } });
// //       return redirect("/app/orders");
// //     }

// //     return null;
// //   } catch (error) {
// //     console.error("Update Error:", error);
// //     return json({ status: "error", message: "Failed to update order" });
// //   }
// // };

// // /* -------------------- COMPONENT -------------------- */
// // export default function OrderDetails() {
// //   const { order } = useLoaderData();
// //   const submit = useSubmit();
// //   const navigate = useNavigate();
// //   const navigation = useNavigation();
  
// //   const isSaving = navigation.state === "submitting";

// //   // --- State ---
// //   const [formState, setFormState] = useState({
// //     status: order.status,
// //     paymentStatus: order.paymentStatus,
// //     notes: order.notes || "",
// //     productionStatus: order.productionStatus || "NOT_STARTED",
// //   });

// //   // Modal State
// //   const [isModalOpen, setIsModalOpen] = useState(false);
// //   const [pendingProductionStatus, setPendingProductionStatus] = useState(null);
// //   const [logNote, setLogNote] = useState("");

// //   // --- Logic Checks ---
// //   const isMainStatusInProduction = formState.status === "PRODUCTION";
// //   const isProductionCompleted = formState.productionStatus === "COMPLETED";

// //   const isMainStatusDisabled = isMainStatusInProduction && !isProductionCompleted;
// //   const isProductionDisabled = isProductionCompleted;

// //   // --- Handlers ---
// //   const handleUpdateOrder = () => {
// //     const fd = new FormData();
// //     fd.append("intent", "update_order");
// //     fd.append("status", formState.status);
// //     fd.append("paymentStatus", formState.paymentStatus);
// //     fd.append("notes", formState.notes);
// //     submit(fd, { method: "POST" });
// //   };

// //   const initiateProductionChange = (newStatus) => {
// //     setPendingProductionStatus(newStatus);
// //     setLogNote("");
// //     setIsModalOpen(true);
// //   };

// //   const confirmProductionChange = () => {
// //     if (!pendingProductionStatus) return;

// //     setFormState(prev => ({ ...prev, productionStatus: pendingProductionStatus }));
    
// //     const fd = new FormData();
// //     fd.append("intent", "update_production");
// //     fd.append("productionStatus", pendingProductionStatus);
// //     fd.append("logNote", logNote);
    
// //     submit(fd, { method: "POST" });
    
// //     setIsModalOpen(false);
// //     setPendingProductionStatus(null);
// //   };

// //   const closeModal = () => {
// //     setIsModalOpen(false);
// //     setPendingProductionStatus(null);
// //   };

// //   const handleDelete = () => {
// //     if (confirm("Are you sure you want to delete this order?")) {
// //       const fd = new FormData();
// //       fd.append("intent", "delete");
// //       submit(fd, { method: "POST" });
// //     }
// //   };

// //   // --- Options ---
// //   const orderStatusOptions = [
// //     { label: "Pending", value: "PENDING" },
// //     { label: "Confirmed", value: "CONFIRMED" },
// //     { label: "Processing", value: "PROCESSING" },
// //     { label: "Production", value: "PRODUCTION" },
// //     { label: "Ready for Dispatch", value: "READY_FOR_DISPATCH" },
// //     { label: "Dispatched", value: "DISPATCHED" },
// //     { label: "Delivered", value: "DELIVERED" },
// //     { label: "Cancelled", value: "CANCELLED" },
// //   ];

// //   const paymentStatusOptions = [
// //     { label: "Unpaid", value: "UNPAID" },
// //     { label: "Partial", value: "PARTIAL" },
// //     { label: "Paid", value: "PAID" },
// //     { label: "Refunded", value: "REFUNDED" },
// //   ];

// //   const currentProdIndex = PRODUCTION_STEPS.indexOf(order.productionStatus || "NOT_STARTED");
// //   const productionOptions = PRODUCTION_STEPS.map(step => ({
// //     label: step.replace(/_/g, " "),
// //     value: step,
// //     disabled: PRODUCTION_STEPS.indexOf(step) < currentProdIndex
// //   }));

// //   // --- Table Rows ---
// //   const rowMarkup = order.items.map((item, index) => (
// //     <IndexTable.Row id={item.id} key={item.id} position={index}>
// //       <IndexTable.Cell>
// //         <Text fontWeight="bold">{item.productName}</Text>
// //         <Text variant="bodySm" tone="subdued">SKU: {item.sku || "N/A"}</Text>
// //       </IndexTable.Cell>
// //       <IndexTable.Cell>
// //         <BlockStack gap="100">
// //           <Text variant="bodySm">{item.doorStyleName}</Text>
// //           <Text variant="bodySm" tone="subdued">{item.colorName} / {item.finishName}</Text>
// //         </BlockStack>
// //       </IndexTable.Cell>
// //       <IndexTable.Cell>
// //          {item.dimensions && Object.entries(item.dimensions).map(([k, v]) => (
// //            <Text variant="bodyXs" key={k}>{k}: {v}mm</Text>
// //          ))}
// //       </IndexTable.Cell>
// //       <IndexTable.Cell>{item.quantity}</IndexTable.Cell>
// //       <IndexTable.Cell>${item.unitPrice.toFixed(2)}</IndexTable.Cell>
// //       <IndexTable.Cell><Text fontWeight="bold">${item.totalPrice.toFixed(2)}</Text></IndexTable.Cell>
// //     </IndexTable.Row>
// //   ));

// //   return (
// //     <Page
// //     fullWidth
// //       title={order.orderNumber}
// //       titleMetadata={<Badge tone={getStatusTone(order.status)}>{order.status.replace(/_/g, " ")}</Badge>}
// //       subtitle={`Placed on ${new Date(order.createdAt).toLocaleDateString()}`}
// //       backAction={{ content: "Orders", url: "/app/orders" }}
// //       secondaryActions={[
// //         { content: "Print Order", icon: PrintIcon, onAction: () => window.print() },
// //         { content: "Delete Order", icon: DeleteIcon, destructive: true, onAction: handleDelete },
// //       ]}
// //       primaryAction={{
// //         content: "Save Changes",
// //         onAction: handleUpdateOrder,
// //         loading: isSaving && navigation.formData?.get("intent") === "update_order",
// //         disabled: isMainStatusDisabled
// //       }}
// //     >
// //       <Modal
// //         open={isModalOpen}
// //         onClose={closeModal}
// //         title="Update Production Stage"
// //         primaryAction={{ content: 'Update Stage', onAction: confirmProductionChange }}
// //         secondaryActions={[{ content: 'Cancel', onAction: closeModal }]}
// //       >
// //         <Modal.Section>
// //           <BlockStack gap="400">
// //             <TextContainer>
// //               <p>You are moving production from <strong>{formState.productionStatus.replace(/_/g, " ")}</strong> to <strong>{pendingProductionStatus?.replace(/_/g, " ")}</strong>.</p>
// //             </TextContainer>
// //             <TextField
// //               label="Log Note"
// //               value={logNote}
// //               onChange={setLogNote}
// //               placeholder="e.g. Quality check passed by John..."
// //               autoComplete="off"
// //               multiline={3}
// //               helpText="This note will be saved in the production history logs."
// //             />
// //           </BlockStack>
// //         </Modal.Section>
// //       </Modal>

// //       <Layout>
// //         {/* LEFT COLUMN */}
// //         <Layout.Section>
// //           <Card padding="0">
// //             <Box padding="400">
// //                <Text variant="headingMd">Ordered Items</Text>
// //             </Box>
// //             <IndexTable
// //               resourceName={{ singular: "item", plural: "items" }}
// //               itemCount={order.items.length}
// //               headings={[{ title: "Product" }, { title: "Configuration" }, { title: "Dimensions" }, { title: "Qty" }, { title: "Price" }, { title: "Total" }]}
// //               selectable={false}
// //             >
// //               {rowMarkup}
// //             </IndexTable>
// //           </Card>

// //           <Box paddingBlockStart="400">
// //             <Card>
// //               <BlockStack gap="200" align="end">
// //                  <InlineStack gap="1000"><Text tone="subdued">Subtotal</Text><Text>${order.subtotal.toFixed(2)}</Text></InlineStack>
// //                  <InlineStack gap="1000"><Text tone="subdued">Discount</Text><Text>- ${order.discount.toFixed(2)}</Text></InlineStack>
// //                  <InlineStack gap="1000"><Text tone="subdued">Tax</Text><Text>${order.tax.toFixed(2)}</Text></InlineStack>
// //                  <Divider />
// //                  <InlineStack gap="1000"><Text fontWeight="bold" variant="headingMd">Total</Text><Text fontWeight="bold" variant="headingMd">${order.total.toFixed(2)}</Text></InlineStack>
// //               </BlockStack>
// //             </Card>
// //           </Box>

// //           {/* --- NEW: PRODUCTION HISTORY LOGS --- */}
// //           {order.statusLogs && order.statusLogs.length > 0 && (
// //             <Box paddingBlockStart="400">
// //               <Card>
// //                 <BlockStack gap="400">
// //                   <Text variant="headingMd">Production History</Text>
// //                   <BlockStack gap="400">
// //                     {order.statusLogs.map((log, index) => (
// //                       <Box key={log.id}>
// //                         <BlockStack gap="200">
// //                           <InlineStack align="space-between">
// //                             <InlineStack gap="200">
// //                               <Badge tone="info">{log.fromStatus.replace(/_/g, " ")}</Badge>
// //                               <Text> → </Text>
// //                               <Badge tone="success">{log.toStatus.replace(/_/g, " ")}</Badge>
// //                             </InlineStack>
// //                             <Text variant="bodyXs" tone="subdued">
// //                               {new Date(log.createdAt).toLocaleString()}
// //                             </Text>
// //                           </InlineStack>
                          
// //                           {log.note && (
// //                             <Text as="p" variant="bodyMd">{log.note}</Text>
// //                           )}
                          
// //                           <Text variant="bodyXs" tone="subdued">
// //                             Changed by: {log.changedBy}
// //                           </Text>
// //                         </BlockStack>
// //                         {index < order.statusLogs.length - 1 && (
// //                           <Box paddingBlockStart="400"><Divider /></Box>
// //                         )}
// //                       </Box>
// //                     ))}
// //                   </BlockStack>
// //                 </BlockStack>
// //               </Card>
// //             </Box>
// //           )}

// //         </Layout.Section>

// //         {/* RIGHT COLUMN */}
// //         <Layout.Section variant="oneThird">
          
// //           {/* PRODUCTION STATUS CARD */}
// //           {isMainStatusInProduction && (
// //             <Box paddingBlockEnd="400">
// //               <Card>
// //                 <BlockStack gap="400">
// //                   <InlineStack align="space-between">
// //                     <Text variant="headingMd" tone={isProductionCompleted ? "success" : "caution"}>Production Status</Text>
// //                     {isProductionCompleted && <Badge tone="success">Done</Badge>}
// //                   </InlineStack>
// //                   <Select
// //                     label="Current Stage"
// //                     options={productionOptions}
// //                     value={formState.productionStatus}
// //                     onChange={initiateProductionChange}
// //                     disabled={isProductionDisabled || isSaving}
// //                   />
// //                   <Text variant="bodyXs" tone="subdued">Step {PRODUCTION_STEPS.indexOf(formState.productionStatus) + 1} of {PRODUCTION_STEPS.length}</Text>
// //                 </BlockStack>
// //               </Card>
// //             </Box>
// //           )}

// //           {/* Standard Order Management */}
// //           <Card>
// //             <BlockStack gap="400">
// //               <Text variant="headingMd">Order Management</Text>
// //               <Select
// //                 label="Order Status"
// //                 options={orderStatusOptions}
// //                 value={formState.status}
// //                 onChange={(v) => setFormState(prev => ({...prev, status: v}))}
// //                 disabled={isMainStatusDisabled} 
// //                 helpText={isMainStatusDisabled ? "Order is locked until production is marked COMPLETED." : ""}
// //               />
// //               <Select
// //                 label="Payment Status"
// //                 options={paymentStatusOptions}
// //                 value={formState.paymentStatus}
// //                 onChange={(v) => setFormState(prev => ({...prev, paymentStatus: v}))}
// //               />
// //               <TextField
// //                 label="Internal Notes"
// //                 value={formState.notes}
// //                 onChange={(v) => setFormState(prev => ({...prev, notes: v}))}
// //                 multiline={3}
// //                 autoComplete="off"
// //               />
// //             </BlockStack>
// //           </Card>

// //           {/* Customer Details */}
// //           <Box paddingBlockStart="400">
// //             <Card>
// //               <BlockStack gap="400">
// //                 <InlineStack align="space-between">
// //                    <Text variant="headingMd">Customer</Text>
// //                    {order.quotation && (
// //                       <Button variant="plain" url={`/app/quote/${order.quotation.id}`} icon={ExternalIcon}>View Quote</Button>
// //                    )}
// //                 </InlineStack>
// //                 <BlockStack gap="100">
// //                   <Text fontWeight="bold">{order.customerName}</Text>
// //                   {order.company && <Text tone="subdued">{order.company}</Text>}
// //                 </BlockStack>
// //                 <BlockStack gap="200">
// //                   <Text variant="headingSm">Contact</Text>
// //                   <Text tone="subdued">{order.customerEmail}</Text>
// //                 </BlockStack>
// //               </BlockStack>
// //             </Card>
// //           </Box>
// //         </Layout.Section>
// //       </Layout>
// //     </Page>
// //   );
// // }



// import { json } from "@remix-run/node";
// import { useLoaderData, useFetcher } from "@remix-run/react";
// import { useState, useEffect } from "react";
// import {
//   Page,
//   Layout,
//   Card,
//   Text,
//   Badge,
//   BlockStack,
//   InlineGrid,
//   Box,
//   IndexTable,
//   Icon,
//   Select,
//   Button,
//   TextField,
//   Divider
// } from "@shopify/polaris";
// import {
//   DeliveryIcon,

//   ArrowRightIcon,
//   CalendarIcon
// } from "@shopify/polaris-icons";
// import db from "../db.server";
// import { authenticate } from "../shopify.server";

// // --- Constants ---
// const ORDER_STATUS_OPTIONS = [
//   { label: "Pending", value: "PENDING" },
//   { label: "Confirmed", value: "CONFIRMED" },
//   { label: "Processing", value: "PROCESSING" },
//   { label: "Production", value: "PRODUCTION" },
//   { label: "Ready for Dispatch", value: "READY_FOR_DISPATCH" },
//   { label: "Dispatched", value: "DISPATCHED" },
//   { label: "Delivered", value: "DELIVERED" },
//   { label: "Cancelled", value: "CANCELLED" },
// ];

// const PRODUCTION_STEPS = [
//   { label: "Not Started", value: "NOT_STARTED" },
//   { label: "Awaiting Approval", value: "AWAITING_APPROVAL" },
//   { label: "Approved", value: "APPROVED" },
//   { label: "Cutting", value: "CUTTING" },
//   { label: "Assembly", value: "ASSEMBLY" },
//   { label: "Finishing", value: "FINISHING" },
//   { label: "Quality Check", value: "QUALITY_CHECK" },
//   { label: "Completed", value: "COMPLETED" },
// ];

// // --- Loader ---
// export const loader = async ({ request, params }) => {
//   await authenticate.admin(request);
//   const orderId = Number(params.id);

//   if (isNaN(orderId)) throw new Response("Invalid ID", { status: 400 });

//   const order = await db.order.findUnique({
//     where: { id: orderId },
//     include: {
//       items: true,
//       statusLogs: {
//         orderBy: { createdAt: "desc" },
//         take: 10,
//       },
//     },
//   });

//   return json({ order });
// };

// // --- Action ---
// export const action = async ({ request, params }) => {
//   const { admin } = await authenticate.admin(request);
//   const orderId = Number(params.id);
//   const formData = await request.formData();
  
//   const intent = formData.get("intent");
//   const newValue = formData.get("value");
//   const note = formData.get("note"); // Get the optional note

//   if (!newValue) return json({ error: "No value provided" }, { status: 400 });

//   if (intent === "updateOrderStatus") {
//     await db.order.update({
//       where: { id: orderId },
//       data: { status: newValue },
//     });
//   } 
  
//   else if (intent === "updateProductionStatus") {
//     const currentOrder = await db.order.findUnique({ where: { id: orderId } });

//     await db.$transaction([
//       db.order.update({
//         where: { id: orderId },
//         data: { productionstatus: newValue },
//       }),
//       db.productionStatusLog.create({
//         data: {
//           orderId: orderId,
//           fromStatus: currentOrder.productionstatus,
//           toStatus: newValue,
//           changedBy: "Admin",
//           note: note || null, // Save the note if it exists
//         }
//       })
//     ]);
//   }

//   return json({ success: true });
// };

// // --- Helper Components ---
// const getStatusBadge = (status) => {
//   const statusMap = {
//     PENDING: "attention",
//     CONFIRMED: "info",
//     PROCESSING: "info",
//     PRODUCTION: "warning",
//     READY_FOR_DISPATCH: "success",
//     DISPATCHED: "success",
//     DELIVERED: "success",
//     CANCELLED: "critical",
//   };
//   return <Badge tone={statusMap[status] || "new"}>{status.replace(/_/g, " ")}</Badge>;
// };

// const formatCurrency = (amount) => {
//   return new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(amount || 0);
// };

// // --- Main Component ---
// export default function OrderDetails() {
//   const { order } = useLoaderData();
//   const fetcher = useFetcher();
//   const isSubmitting = fetcher.state !== "idle";

//   // --- State for Production Update Block ---
//   // We use local state here so the user can select options/type notes 
//   // without triggering a submit immediately.
//   const [draftProdStatus, setDraftProdStatus] = useState(order.productionstatus);
//   const [draftNote, setDraftNote] = useState("");

//   // Sync state if external order data changes (e.g. after a submit finishes)
//   useEffect(() => {
//     setDraftProdStatus(order.productionstatus);
//     setDraftNote(""); // Clear note after successful update
//   }, [order.productionstatus]);

//   // --- Handlers ---

//   // 1. Order Status (Immediate Update)
//   const handleOrderStatusChange = (value) => {
//     fetcher.submit(
//       { intent: "updateOrderStatus", value },
//       { method: "post" }
//     );
//   };

//   // 2. Production Status (Manual Update via Button)
//   const handleProductionUpdate = () => {
//     fetcher.submit(
//       { 
//         intent: "updateProductionStatus", 
//         value: draftProdStatus, 
//         note: draftNote 
//       },
//       { method: "post" }
//     );
//   };

//   const renderDimensions = (dimJson) => {
//     if (!dimJson) return "-";
//     const { width, height, depth } = dimJson;
//     return `${width || 0}W x ${height || 0}H x ${depth || 0}D`;
//   };

//   // Optimistic UI for the Page Title Badge
//   const optimisticOrderStatus = fetcher.formData?.get("intent") === "updateOrderStatus" 
//     ? fetcher.formData.get("value") 
//     : order.status;

//   return (
//     <Page
//     fullWidth
//       backAction={{ content: "Orders", url: "/app/orders" }}
//       title={`Order ${order.orderNumber}`}
//       titleMetadata={getStatusBadge(optimisticOrderStatus)}
//       subtitle={`Placed on ${new Date(order.createdAt).toLocaleDateString()}`}
//     >
//       <Layout>
//         {/* --- LEFT COLUMN --- */}
//         <Layout.Section>
//           <BlockStack gap="500">
            
//             {/* Status Management Card */}
//             <Card>
//               <BlockStack gap="400">
//                 <Text variant="headingSm" as="h3">Order Management</Text>
                
//                 {/* Main Status Dropdown */}
//                 <InlineGrid columns={["oneThird", "twoThirds"]} gap="400" alignItems="center">
//                     <Text variant="bodyMd" fontWeight="bold">Order Status</Text>
//                     <Select
//                         label="Order Status"
//                         labelHidden
//                         options={ORDER_STATUS_OPTIONS}
//                         onChange={handleOrderStatusChange}
//                         value={optimisticOrderStatus}
//                         disabled={isSubmitting}
//                     />
//                 </InlineGrid>

//                 {/* Conditional Production Status Block */}
//                 {optimisticOrderStatus === "PRODUCTION" && (
//                   <Box 
//                     background="bg-surface-secondary" 
//                     padding="400" 
//                     borderRadius="200"
//                     borderColor="border"
//                     borderWidth="025"
//                   >
//                     <BlockStack gap="400">
//                         <InlineGrid columns="auto 1fr" alignItems="center" gap="200">
//                              <Icon source={DeliveryIcon} tone="base"/>
//                              <Text variant="headingSm" as="h4">Production Control</Text>
//                         </InlineGrid>
                        
//                         <InlineGrid columns={["oneHalf", "oneHalf"]} gap="300">
//                             <Select
//                                 label="Update Stage"
//                                 options={PRODUCTION_STEPS}
//                                 onChange={setDraftProdStatus}
//                                 value={draftProdStatus}
//                                 disabled={isSubmitting}
//                             />
//                             <TextField
//                                 label="Note (Optional)"
//                                 value={draftNote}
//                                 onChange={setDraftNote}
//                                 placeholder="e.g. Delayed due to cutting issue"
//                                 autoComplete="off"
//                                 disabled={isSubmitting}
//                             />
//                         </InlineGrid>

//                         <InlineGrid columns="1fr auto">
//                             <Box /> 
//                             <Button 
//                                 variant="primary" 
//                                 onClick={handleProductionUpdate} 
//                                 loading={isSubmitting}
//                                 disabled={draftProdStatus === order.productionstatus && !draftNote} // Disable if no change
//                             >
//                                 Update Status
//                             </Button>
//                         </InlineGrid>
//                     </BlockStack>
//                   </Box>
//                 )}

//                 {/* Booking Link */}
//                 {order.productionstatus === "COMPLETED" && (
//                     <Box 
//                         padding="400" 
//                         background="bg-surface-success" 
//                         borderRadius="200"
//                         borderColor="border-success"
//                         borderWidth="025"
//                     >
//                         <BlockStack gap="300" align="center">
//                             <InlineGrid columns="auto 1fr" gap="200" alignItems="center">
//                                 <Icon source={DeliveryIcon} tone="success"/>
//                                 <Text variant="bodyMd" fontWeight="bold" tone="success">Production Completed!</Text>
//                             </InlineGrid>
                            
//                             <Button 
//                                 variant="primary" 
//                                 tone="success" 
//                                 url={`/app/bookings/new?orderId=${order.id}`} 
//                                 fullWidth
//                             >
//                                 Book Depot / Delivery Slot
//                             </Button>
//                         </BlockStack>
//                     </Box>
//                 )}
//               </BlockStack>
//             </Card>

//             {/* Production Logs Timeline */}
//             <Card>
//                 <BlockStack gap="400">
//                     <Text variant="headingSm" as="h3">Activity Log</Text>
//                     {order.statusLogs.length === 0 ? (
//                         <Text tone="subdued">No activity recorded yet.</Text>
//                     ) : (
//                         <BlockStack gap="0">
//                             {order.statusLogs.map((log, index) => (
//                                 <Box key={log.id} paddingBlock="300" borderBlockEndWidth={index < order.statusLogs.length - 1 ? "025" : "0"} borderColor="border-subdued">
//                                     <BlockStack gap="200">
//                                         {/* Status Change Line */}
//                                         <InlineGrid columns="auto auto auto 1fr" gap="200" alignItems="center">
//                                             <Badge size="small">{log.fromStatus}</Badge>
//                                             <Icon source={ArrowRightIcon} tone="subdued"/> 
//                                             <Badge size="small" tone="info">{log.toStatus}</Badge>
//                                             <Text alignment="end" variant="bodySm" tone="subdued">
//                                                 {new Date(log.createdAt).toLocaleString()}
//                                             </Text>
//                                         </InlineGrid>
                                        
//                                         {/* Optional Note Display */}
//                                         {log.note && (
//                                             <Box paddingInlineStart="200" borderInlineStartWidth="025" borderColor="border-hover">
//                                                 <Text as="p" variant="bodyMd">{log.note}</Text>
//                                             </Box>
//                                         )}
                                        
//                                         <Text variant="bodySm" tone="subdued">
//                                             Updated by {log.changedBy || "System"}
//                                         </Text>
//                                     </BlockStack>
//                                 </Box>
//                             ))}
//                         </BlockStack>
//                     )}
//                 </BlockStack>
//             </Card>

//             {/* Order Items Table */}
//             <Card padding="0">
//               <IndexTable
//                 resourceName={{ singular: "item", plural: "items" }}
//                 itemCount={order.items.length}
//                 headings={[
//                   { title: "Product" },
//                   { title: "Dimensions" },
//                   { title: "Qty", alignment: "end" },
//                   { title: "Total", alignment: "end" },
//                 ]}
//                 selectable={false}
//               >
//                 {order.items.map((item, index) => (
//                   <IndexTable.Row id={item.id} key={item.id} position={index}>
//                     <IndexTable.Cell>
//                         <Text fontWeight="bold">{item.productName}</Text>
//                         <Text variant="bodySm" tone="subdued">{item.sku}</Text>
//                     </IndexTable.Cell>
//                     <IndexTable.Cell>{renderDimensions(item.dimensions)}</IndexTable.Cell>
//                     <IndexTable.Cell><Text alignment="end">{item.quantity}</Text></IndexTable.Cell>
//                     <IndexTable.Cell><Text alignment="end">{formatCurrency(item.totalPrice)}</Text></IndexTable.Cell>
//                   </IndexTable.Row>
//                 ))}
//               </IndexTable>
//             </Card>

//           </BlockStack>
//         </Layout.Section>

//         {/* --- RIGHT COLUMN --- */}
//         <Layout.Section variant="oneThird">
//           <BlockStack gap="500">
//              <Card>
//                 <BlockStack gap="200">
//                     <Text variant="headingSm" as="h3">Customer</Text>
//                     <Text variant="bodyMd" fontWeight="bold">{order.customerName}</Text>
//                     <Text tone="subdued">{order.customerEmail}</Text>
//                     <Text tone="subdued">{order.customerPhone}</Text>
//                 </BlockStack>
//             </Card>
            
//             <Card>
//                 <BlockStack gap="200">
//                     <Text variant="headingSm" as="h3">Financials</Text>
//                     <InlineGrid columns="1fr auto">
//                         <Text>Subtotal</Text>
//                         <Text>{formatCurrency(order.subtotal)}</Text>
//                     </InlineGrid>
//                     <InlineGrid columns="1fr auto">
//                         <Text>Tax</Text>
//                         <Text>{formatCurrency(order.tax)}</Text>
//                     </InlineGrid>
//                     <Divider />
//                     <InlineGrid columns="1fr auto">
//                         <Text fontWeight="bold">Total</Text>
//                         <Text fontWeight="bold">{formatCurrency(order.total)}</Text>
//                     </InlineGrid>
//                 </BlockStack>
//             </Card>
//           </BlockStack>
//         </Layout.Section>
//       </Layout>
//     </Page>
//   );
// }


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
    const currentOrder = await db.order.findUnique({ where: { id: orderId } });

    await db.$transaction([
      db.order.update({
        where: { id: orderId },
        data: { productionstatus: newValue },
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

  // --- State for Production Update Block ---
  const [draftProdStatus, setDraftProdStatus] = useState(order.productionstatus);
  const [draftNote, setDraftNote] = useState("");

  // Sync state if external order data changes
  useEffect(() => {
    setDraftProdStatus(order.productionstatus);
    setDraftNote(""); 
  }, [order.productionstatus]);

  // --- Handlers ---
  const handleOrderStatusChange = (value) => {
    fetcher.submit({ intent: "updateOrderStatus", value }, { method: "post" });
  };

  const handleProductionUpdate = () => {
    fetcher.submit(
      { intent: "updateProductionStatus", value: draftProdStatus, note: draftNote },
      { method: "post" }
    );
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
          {/* Dimensions */}
          {/* <BlockStack gap="050">
             <Text variant="bodyXs" tone="subdued">DIMENSIONS</Text>
             <Text variant="bodySm">
               {dims.width || 0}W x {dims.height || 0}H x {dims.depth || 0}D mm
             </Text>
          </BlockStack> */}

          {/* Dynamic Options Loop */}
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
                        {/* Thumbnail Placeholder - Can be replaced with real image later */}
                        <Box 
                          background="bg-fill-tertiary" 
                          minWidth="60px" 
                          minHeight="60px" 
                          borderRadius="100" 
                          padding="300"
                        >
                           <Icon source={ProductIcon} tone="subdued" />
                        </Box>
                        
                        {/* Rich Details */}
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
              
              {/* Financial Summary Footer within Items Card */}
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
          {/* 2. Production Control Panel (Conditional) */}
            {optimisticOrderStatus === "PRODUCTION" && (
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
                        <Button 
                          variant="primary" 
                          onClick={handleProductionUpdate} 
                          loading={isSubmitting}
                          disabled={draftProdStatus === order.productionstatus && !draftNote}
                        >
                          Update Stage
                        </Button>
                     </InlineGrid>
                  </Box>

                  {order.productionstatus === "COMPLETED" && (
                     <Box padding="300" background="bg-surface-success" borderRadius="200">
                        <InlineStack align="space-between" blockAlign="center">
                           <Text tone="success" fontWeight="bold">Production complete. Ready for logistics.</Text>
                           <Button url={`/app/booking_new?orderId=${order.id}`}>Book Delivery</Button>
                        </InlineStack>
                     </Box>
                  )}
                </BlockStack>
              </Card>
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
                {/* Note: In a real app, you would add a TextField here for 'internal notes' and a save button */}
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