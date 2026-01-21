// import { useState, useEffect, useCallback } from "react";
// import { json } from "@remix-run/node";
// import {
//   useLoaderData,
//   useSubmit,
//   useActionData,
//   useNavigation
// } from "@remix-run/react";
// import {
//   Page,
//   Layout,
//   Card,
//   Modal,
//   FormLayout,
//   TextField,
//   Text,
//   Frame,
//   Toast,
//   Checkbox,
//   BlockStack,
//   DatePicker,
//   Icon,
//   Select,
//   DropZone,
//   Thumbnail
// } from "@shopify/polaris";
// import { PlusIcon, CalendarIcon, NoteIcon } from "@shopify/polaris-icons";
// import { authenticate } from "../shopify.server";
// import prisma from "../db.server";
// import fs from 'fs';
// import path from 'path';

// // Import the table component
// import { BookingTable } from "../components/Booking/BookingTable";

// // ---------------------------------------------
// // CONSTANTS (Options)
// // ---------------------------------------------
// const ASSEMBLY_OPTIONS = [
//   { label: 'Select Assembly Type...', value: '' },
//   { label: 'Flat Pack', value: 'Flat Pack' },
//   { label: 'Flat Pack Loose', value: 'Flat Pack Loose' },
//   { label: 'Flat Pack Wooden Box', value: 'Flat Pack Wooden Box' },
//   { label: 'Assembled', value: 'Assembled' },
// ];

// const COMPANY_OPTIONS = [
//   { label: 'Select Company...', value: '' },
//   { label: 'DIY Australia (1800 998 178)', value: 'DIY Australia' },
//   { label: 'Flat Pack Kitchens (1300 886 132)', value: 'Flat Pack Kitchens' },
// ];

// const FULFILMENT_OPTIONS = [
//   { label: 'Select Fulfilment...', value: '' },
//   { label: 'Delivery', value: 'Delivery' },
//   { label: 'Factory Pickup (23B Forrester St, Kingsgrove)', value: 'Factory Pickup' },
//   { label: 'Depot Pick Up', value: 'Depot Pick Up' },
// ];

// // ---------------------------------------------
// // ACTION
// // ---------------------------------------------
// export const action = async ({ request }) => {
//   await authenticate.admin(request);

//   const formData = await request.formData();
//   const data = { ...Object.fromEntries(formData) };
  
//   const intent = data.intent?.toString().trim().toLowerCase() || "";
//   const id = data.id ? Number(data.id) : null;

//   // File Upload Logic
//   let connoteFileName = null;
//   if (data.connote_file_upload && typeof data.connote_file_upload !== 'string') {
//       const file = data.connote_file_upload;
//       if(file.name) {
//         const timestamp = Date.now();
//         const ext = path.extname(file.name);
//         const uniqueName = `connote_${timestamp}${ext}`;
//         const uploadDir = path.resolve("./public/uploads");
        
//         if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
        
//         const buffer = Buffer.from(await file.arrayBuffer());
//         fs.writeFileSync(path.join(uploadDir, uniqueName), buffer);
//         connoteFileName = `/uploads/${uniqueName}`;
//       }
//   }

//   // Helper to parse dates safely
//   const parseDate = (d) => (d ? new Date(d) : null);

//   const cleanData = {
//     company: data.company || "",
//     jobName: data.jobName || "",
//     jobNumber: data.jobNumber || "",
//     addressline1: data.addressline1 || "",
//     assemblyType: data.assemblyType || "",
//     fulfilmentType: data.fulfilmentType || "",
//     availableDate: parseDate(data.availableDate),
//     notes: data.notes || "",
//     isBookingMade: data.isBookingMade === "true",
//     tracking_number: data.tracking_number || "",
//   };

//   if (connoteFileName) {
//       cleanData.connote_file = connoteFileName;
//   }

//   try {
//     if (intent === "delete") {
//       await prisma.bookings.delete({ where: { id } });
//       return json({ status: "success", message: "Booking deleted successfully" });
//     }
//     if (intent === "create") {
//       await prisma.bookings.create({ data: cleanData });
//       return json({ status: "success", message: "Booking created successfully" });
//     }
//     if (intent === "update") {
//       await prisma.bookings.update({ where: { id }, data: cleanData });
//       return json({ status: "success", message: "Booking updated successfully" });
//     }
//     return json({ status: "error", message: "Unknown action" });
//   } catch (err) {
//     console.error("ACTION ERROR:", err);
//     return json({ status: "error", message: err.message }, { status: 500 });
//   }
// };

// // ---------------------------------------------
// // LOADER
// // ---------------------------------------------
// export const loader = async ({ request }) => {
//   await authenticate.admin(request);
//   const bookings = await prisma.bookings.findMany({ orderBy: { createdAt: "desc" } });
//   return json({ bookings });
// };

// // ---------------------------------------------
// // COMPONENT
// // ---------------------------------------------
// export default function BookingsPage() {
//   const { bookings } = useLoaderData();
//   const submit = useSubmit();
//   const actionData = useActionData();
//   const nav = useNavigation();

//   const isSaving = nav.state === "submitting" && nav.formData?.get("intent") !== "delete";
//   const isDeleting = nav.state === "submitting" && nav.formData?.get("intent") === "delete";

//   const [modalOpen, setModalOpen] = useState(false);
//   const [activeId, setActiveId] = useState(null);
//   const [toastMsg, setToastMsg] = useState(null);
//   const [deleteModalOpen, setDeleteModalOpen] = useState(false);
//   const [deleteTarget, setDeleteTarget] = useState(null);
//   const [file, setFile] = useState(null);

//   // Date Picker State
//   const [showDatePicker, setShowDatePicker] = useState(false);
//   const [selectedDate, setSelectedDate] = useState(new Date());

//   // Validation State
//   const [errors, setErrors] = useState({});

//   const [form, setForm] = useState({
//     company: "",
//     jobName: "",
//     jobNumber: "",
//     addressline1: "",
//     assemblyType: "",
//     fulfilmentType: "",
//     availableDate: "",
//     notes: "",
//     isBookingMade: "false",
//     tracking_number: "",
//     connote_file: ""
//   });

//   const resetForm = () => {
//     setForm({
//       company: "",
//       jobName: "",
//       jobNumber: "",
//       addressline1: "",
//       assemblyType: "",
//       fulfilmentType: "",
//       availableDate: "",
//       notes: "",
//       isBookingMade: "false",
//       tracking_number: "",
//       connote_file: ""
//     });
//     setErrors({});
//     setFile(null);
//     setActiveId(null);
//     setSelectedDate(new Date());
//   };

//   const toggleModal = () => {
//     if (modalOpen) resetForm();
//     setModalOpen(!modalOpen);
//   };

//   useEffect(() => {
//     if (!actionData) return;
//     if (actionData.status === "success") {
//       setToastMsg(actionData.message);
//       toggleModal();
//     } else if (actionData.status === "error") {
//       setToastMsg(`Error: ${actionData.message}`);
//     }
//   }, [actionData]);

//   const handleEdit = (item) => {
//     setActiveId(item.id);
//     const dateVal = item.availableDate ? new Date(item.availableDate) : new Date();
    
//     setForm({
//       company: item.company || "",
//       jobName: item.jobName || "",
//       jobNumber: item.jobNumber || "",
//       addressline1: item.addressline1 || "",
//       assemblyType: item.assemblyType || "",
//       fulfilmentType: item.fulfilmentType || "",
//       availableDate: item.availableDate || "",
//       notes: item.notes || "",
//       isBookingMade: String(item.isBookingMade),
//       tracking_number: item.tracking_number || "",
//       connote_file: item.connote_file || ""
//     });
//     setErrors({});
//     setSelectedDate(dateVal);
//     setModalOpen(true);
//   };

//   // Helper to update form and clear specific error
//   const handleFormChange = (key, value) => {
//     setForm(prev => ({ ...prev, [key]: value }));
//     if (errors[key]) {
//       setErrors(prev => ({ ...prev, [key]: null }));
//     }
//   };

//   const handleDateChange = ({ start }) => {
//     setSelectedDate(start);
//     const isoDate = start.toISOString();
//     setForm(prev => ({ ...prev, availableDate: isoDate }));
//     if (errors.availableDate) {
//       setErrors(prev => ({ ...prev, availableDate: null }));
//     }
//     setShowDatePicker(false);
//   };
  
//   const handleDropZoneDrop = useCallback((_drop, accepted) => {
//     setFile(accepted[0]);
//   }, []);

//   const validateForm = () => {
//     const newErrors = {};
//     if (!form.jobName?.trim()) newErrors.jobName = "Job Name is required";
//     if (!form.jobNumber?.trim()) newErrors.jobNumber = "Job Number is required";
//     if (!form.company) newErrors.company = "Company is required";
//     if (!form.addressline1?.trim()) newErrors.addressline1 = "Address is required";
//     if (!form.assemblyType) newErrors.assemblyType = "Assembly Type is required";
//     if (!form.fulfilmentType) newErrors.fulfilmentType = "Fulfilment Type is required";
//     if (!form.availableDate) newErrors.availableDate = "Available Date is required";

//     setErrors(newErrors);
//     return Object.keys(newErrors).length === 0;
//   };

//   const handleSave = () => {
//     if (!validateForm()) return;

//     const fd = new FormData();
//     fd.append("intent", activeId ? "update" : "create");
//     if (activeId) fd.append("id", activeId);
    
//     Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    
//     if (file) fd.append("connote_file_upload", file);

//     submit(fd, { method: "POST", encType: "multipart/form-data" });
//   };

//   const handleDelete = (item) => {
//     setDeleteTarget(item);
//     setDeleteModalOpen(true);
//   };

//   const confirmDelete = () => {
//     if (!deleteTarget) return;
//     const fd = new FormData();
//     fd.append("intent", "delete");
//     fd.append("id", deleteTarget.id);
//     submit(fd, { method: "POST" });
//     setDeleteModalOpen(false);
//     setDeleteTarget(null);
//   };

//   return (
//     <Frame>
//       <Page
//         backAction={{ url: "/app" }}
//         title="Bookings"
//         primaryAction={{
//           content: "Create Booking",
//           icon: PlusIcon,
//           onAction: toggleModal
//         }}
//         fullWidth
//       >
//         <Layout>
//           <Layout.Section>
//             <Card padding="0">
//               <BookingTable 
//                 bookings={bookings}
//                 onEdit={handleEdit}
//                 onDelete={handleDelete}
//                 isDeleting={isDeleting}
//               />
//             </Card>
//           </Layout.Section>
//         </Layout>

//         <Modal
//           open={modalOpen}
//           onClose={toggleModal}
//           title={activeId ? "Edit Booking" : "New Booking"}
//           primaryAction={{
//             content: isSaving ? "Saving..." : "Save",
//             onAction: handleSave,
//             disabled: isSaving
//           }}
//           secondaryActions={[{ content: "Cancel", onAction: toggleModal }]}
//           large
//         >
//           <Modal.Section>
//             <FormLayout>
//               <FormLayout.Group>
//                 <TextField
//                   label="Job Name"
//                   value={form.jobName}
//                   onChange={(v) => handleFormChange('jobName', v)}
//                   autoComplete="off"
//                   error={errors.jobName}
//                   requiredIndicator
//                 />

//                 <TextField
//                   label="Job Number"
//                   value={form.jobNumber}
//                   onChange={(v) => handleFormChange('jobNumber', v)}
//                   autoComplete="off"
//                   error={errors.jobNumber}
//                   requiredIndicator
//                 />
//               </FormLayout.Group>
              
//               <Select
//                 label="Company Name"
//                 options={COMPANY_OPTIONS}
//                 value={form.company}
//                 onChange={(v) => handleFormChange('company', v)}
//                 error={errors.company}
//                 requiredIndicator
//               />
           
//               <TextField
//                 label="Address"
//                 value={form.addressline1}
//                 onChange={(v) => handleFormChange('addressline1', v)}
//                 autoComplete="street-address"
//                 error={errors.addressline1}
//                 requiredIndicator
//               />

//               <FormLayout.Group condensed>
//                  <Select
//                     label="Assembly Type"
//                     options={ASSEMBLY_OPTIONS}
//                     value={form.assemblyType}
//                     onChange={(v) => handleFormChange('assemblyType', v)}
//                     error={errors.assemblyType}
//                     requiredIndicator
//                  />
//                  <Select
//                     label="Fulfilment Type"
//                     options={FULFILMENT_OPTIONS}
//                     value={form.fulfilmentType}
//                     onChange={(v) => handleFormChange('fulfilmentType', v)}
//                     error={errors.fulfilmentType}
//                     requiredIndicator
//                  />
//               </FormLayout.Group>

//               <FormLayout.Group>
//                  <div>
//                     <TextField
//                         label="Available Date"
//                         value={selectedDate.toLocaleDateString()}
//                         prefix={<Icon source={CalendarIcon} />}
//                         onFocus={() => setShowDatePicker(true)}
//                         autoComplete="off"
//                         error={errors.availableDate}
//                         requiredIndicator
//                     />
//                     {showDatePicker && (
//                         <Card>
//                             <DatePicker
//                                 month={selectedDate.getMonth()}
//                                 year={selectedDate.getFullYear()}
//                                 onChange={handleDateChange}
//                                 selected={selectedDate}
//                             />
//                         </Card>
//                     )}
//                  </div>

//                  <Checkbox
//                     label="Booking Made"
//                     checked={form.isBookingMade === "true"}
//                     onChange={(checked) => handleFormChange('isBookingMade', checked ? "true" : "false")}
//                     helpText="Has the booking been confirmed with the carrier?"
//                  />
//               </FormLayout.Group>

//               <TextField
//                 label="Notes"
//                 value={form.notes}
//                 onChange={(v) => handleFormChange('notes', v)}
//                 multiline={3}
//                 autoComplete="off"
//               />

//               {/* Conditional Rendering for Tracking Number & Connote File */}
//               {form.isBookingMade === "true" && (
//                 <>
//                     <TextField
//                         label="Tracking Number"
//                         value={form.tracking_number}
//                         onChange={(v) => handleFormChange('tracking_number', v)}
//                         autoComplete="off"
//                     />

//                     <BlockStack gap="200">
//                         <Text>Connote File</Text>
//                         <DropZone allowMultiple={false} onDrop={handleDropZoneDrop}>
//                             {file ? (
//                                 <BlockStack alignment="center">
//                                     <Thumbnail size="small" source={NoteIcon} alt="New File" />
//                                     <Text>{file.name}</Text>
//                                 </BlockStack>
//                             ) : form.connote_file ? (
//                                 <BlockStack alignment="center">
//                                     <Text>Current: {form.connote_file}</Text>
//                                 </BlockStack>
//                             ) : (
//                                 <DropZone.FileUpload actionHint="Upload PDF or Image" />
//                             )}
//                         </DropZone>
//                     </BlockStack>
//                 </>
//               )}

//             </FormLayout>
//           </Modal.Section>
//         </Modal>

//         {deleteModalOpen && (
//           <Modal
//             open={deleteModalOpen}
//             onClose={() => setDeleteModalOpen(false)}
//             title="Delete Booking"
//             primaryAction={{
//               content: isDeleting ? "Deleting..." : "Delete",
//               destructive: true,
//               onAction: confirmDelete,
//               disabled: isDeleting
//             }}
//             secondaryActions={[
//               { content: "Cancel", onAction: () => setDeleteModalOpen(false) }
//             ]}
//           >
//             <Modal.Section>
//               <Text>
//                 Are you sure you want to delete the booking for{" "}
//                 <strong>{deleteTarget?.company} - {deleteTarget?.jobName}</strong>?
//               </Text>
//             </Modal.Section>
//           </Modal>
//         )}

//         {toastMsg && <Toast content={toastMsg} onDismiss={() => setToastMsg(null)} />}
//       </Page>
//     </Frame>
//   );
// }



import { json } from "@remix-run/node";
import { useLoaderData, useNavigate } from "@remix-run/react";
import { Page, Layout, Card, Frame } from "@shopify/polaris";
import { PlusIcon } from "@shopify/polaris-icons";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

// Import your existing table component
import { BookingTable } from "../components/Booking/BookingTable";

// ---------------------------------------------
// LOADER
// ---------------------------------------------
export const loader = async ({ request }) => {
  await authenticate.admin(request);
  const bookings = await prisma.bookings.findMany({
    orderBy: { createdAt: "desc" },
  });
  return json({ bookings });
};

// ---------------------------------------------
// COMPONENT
// ---------------------------------------------
export default function BookingsIndexPage() {
  const { bookings } = useLoaderData();
  const navigate = useNavigate();

  // Navigate to the edit page
  const handleEdit = (item) => {
    navigate(`/app/bookings/${item.id}`);
  };

  // Navigate to create page
  const handleCreate = () => {
    navigate(`/app/booking_new`);
  };

  return (
    <Frame>
      <Page
       backAction={{ url: "/app/operations" }}
        title="Bookings"
        primaryAction={{
          content: "Create Booking",
          icon: PlusIcon,
          onAction: handleCreate,
        }}
        fullWidth
      >
        <Layout>
          <Layout.Section>
            <Card padding="0">
              {/* Note: You should update BookingTable to hide the Delete button since it's moved to the edit page */}
              <BookingTable
                bookings={bookings}
                onEdit={handleEdit}
                onDelete={() => {}} // No-op: Delete is now on the edit page
                isDeleting={false}
              />
            </Card>
          </Layout.Section>
        </Layout>
      </Page>
    </Frame>
  );
}