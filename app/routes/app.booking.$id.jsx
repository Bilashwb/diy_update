import { useState, useCallback, useEffect } from "react";
import { json, redirect } from "@remix-run/node";
import { useLoaderData, useActionData, useSubmit, useNavigation } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  FormLayout,
  TextField,
  Text,
  BlockStack,
  DatePicker,
  Icon,
  Select,
  DropZone,
  Thumbnail,
  Checkbox,
  Modal,
  Banner,
  Button,
  Toast,
  Frame,
  ButtonGroup,
} from "@shopify/polaris";
import { CalendarIcon, DeleteIcon, NoteIcon, SaveIcon, UndoIcon } from "@shopify/polaris-icons";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import fs from "fs";
import path from "path";

// --- CONSTANTS ---
const ASSEMBLY_OPTIONS = [
  { label: "Select Assembly Type...", value: "" },
  { label: "Flat Pack", value: "Flat Pack" },
  { label: "Flat Pack Loose", value: "Flat Pack Loose" },
  { label: "Flat Pack Wooden Box", value: "Flat Pack Wooden Box" },
  { label: "Assembled", value: "Assembled" },
];

const COMPANY_OPTIONS = [
  { label: "Select Company...", value: "" },
  { label: "DIY Australia (1800 998 178)", value: "DIY Australia" },
  { label: "Flat Pack Kitchens (1300 886 132)", value: "Flat Pack Kitchens" },
];

const FULFILMENT_OPTIONS = [
  { label: "Select Fulfilment...", value: "" },
  { label: "Delivery", value: "Delivery" },
  { label: "Factory Pickup (23B Forrester St, Kingsgrove)", value: "Factory Pickup" },
  { label: "Depot Pick Up", value: "Depot Pick Up" },
];

// --- LOADER ---
export const loader = async ({ request, params }) => {
  await authenticate.admin(request);

  // Fetch Booking
  const booking = await prisma.bookings.findUnique({
    where: { id: Number(params.id) },
    include:{order:true}
  });

  // Fetch Depots
  const deports = await prisma.depotLocations.findMany({
    where: { isActive: true },
  });

  if (!booking) throw new Response("Not Found", { status: 404 });

  return json({ booking, deports });
};

// --- ACTION ---
export const action = async ({ request, params }) => {
  await authenticate.admin(request);
  const { id } = params;
  const formData = await request.formData();
  const intent = formData.get("intent");

  // If deleting, we MUST redirect because the page no longer exists
  if (intent === "delete") {
    await prisma.bookings.delete({ where: { id: Number(id) } });
    return redirect("/app/bookings");
  }

  const data = Object.fromEntries(formData);

  // File Upload
  let connoteFileName = null;
  const fileUpload = formData.get("connote_file_upload");
  if (fileUpload && fileUpload instanceof File && fileUpload.name) {
    const timestamp = Date.now();
    const ext = path.extname(fileUpload.name);
    const uniqueName = `connote_${timestamp}${ext}`;
    const uploadDir = path.resolve("./public/uploads");
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    const buffer = Buffer.from(await fileUpload.arrayBuffer());
    fs.writeFileSync(path.join(uploadDir, uniqueName), buffer);
    connoteFileName = `/uploads/${uniqueName}`;
  }

  const parseDate = (d) => (d ? new Date(d) : null);

  // Logic to handle Depot ID
  const depotId =
    data.fulfilmentType === "Depot Pick Up" && data.depotId
      ? parseInt(data.depotId)
      : null;

  const cleanData = {
    company: data.company || "",
    jobName: data.jobName || "",
    jobNumber: data.jobNumber || "",
    addressline1: data.addressline1 || "",
    assemblyType: data.assemblyType || "",
    fulfilmentType: data.fulfilmentType || "",
    availableDate: parseDate(data.availableDate),
    notes: data.notes || "",
    isBookingMade: data.isBookingMade === "true",
    tracking_number: data.tracking_number || "",
    depotId: depotId,
  };

  if (connoteFileName) cleanData.connote_file = connoteFileName;

  try {
    await prisma.bookings.update({
      where: { id: Number(id) },
      data: cleanData,
    });

    // UPDATED: Return success status instead of redirecting
    return json({ status: "success", message: "Booking updated successfully" });

  } catch (error) {
    return json({ status: "error", message: error.message });
  }
};

// --- COMPONENT ---
export default function EditBookingPage() {
  const { booking, deports } = useLoaderData();
  const submit = useSubmit();
  const nav = useNavigation();
  const actionData = useActionData();

  const isSaving = nav.state === "submitting" && nav.formData?.get("intent") !== "delete";
  const isDeleting = nav.state === "submitting" && nav.formData?.get("intent") === "delete";

  // State
  const [form, setForm] = useState({
    company: booking.company || "",
    jobName: booking.jobName || "",
    jobNumber: booking.jobNumber || "",
    addressline1: booking.addressline1 || "",
    assemblyType: booking.assemblyType || "",
    fulfilmentType: booking.fulfilmentType || "",
    depotId: booking.depotId ? String(booking.depotId) : "",
    availableDate: booking.availableDate || "",
    notes: booking.notes || "",
    isBookingMade: String(booking.isBookingMade),
    tracking_number: booking.tracking_number || "",
    connote_file: booking.connote_file || "",
  });

  const [selectedDate, setSelectedDate] = useState(
    booking.availableDate ? new Date(booking.availableDate) : new Date()
  );

  const [file, setFile] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [errors, setErrors] = useState({});
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);


  const today = new Date();
  today.setHours(0, 0, 0, 0);


  // NEW: State for Toast Notification
  const [activeToast, setActiveToast] = useState(false);
  const toggleToast = useCallback(() => setActiveToast((active) => !active), []);

  // NEW: Effect to trigger Toast on success
  useEffect(() => {
    if (actionData?.status === "success") {
      setActiveToast(true);
    }
  }, [actionData]);

  // Format Depots for Select
  const depotOptions = [
    { label: "Select a Depot Location...", value: "" },
    ...deports.map((depot) => ({
      label: `${depot.name} (${depot.suburb}, ${depot.state})`,
      value: String(depot.id),
    })),
  ];

  // Handlers
  const handleFormChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: null }));
  };

  const handleDateChange = ({ start }) => {
    setSelectedDate(start);
    setForm((prev) => ({ ...prev, availableDate: start.toISOString() }));
    setShowDatePicker(false);
    if (errors.availableDate) setErrors((prev) => ({ ...prev, availableDate: null }));
  };

  const handleDropZoneDrop = useCallback((_drop, accepted) => {
    setFile(accepted[0]);
  }, []);

  const validateForm = () => {
    const newErrors = {};
    if (!form.jobName?.trim()) newErrors.jobName = "Job Name is required";
    if (!form.jobNumber?.trim()) newErrors.jobNumber = "Job Number is required";
    if (!form.company) newErrors.company = "Company is required";
    if (!form.assemblyType) newErrors.assemblyType = "Assembly Type is required";
    if (!form.fulfilmentType) newErrors.fulfilmentType = "Fulfilment Type is required";
    if (!form.availableDate) newErrors.availableDate = "Earliest Date is required";

    if (form.fulfilmentType === "Depot Pick Up") {
      if (!form.depotId) newErrors.depotId = "Please select a depot location";
    } else {
      if (!form.addressline1?.trim()) newErrors.addressline1 = "Address is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (!validateForm()) return;
    const fd = new FormData();
    fd.append("intent", "save");
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (file) fd.append("connote_file_upload", file);
    submit(fd, { method: "POST", encType: "multipart/form-data" });
  };

  const handleDelete = () => {
    const fd = new FormData();
    fd.append("intent", "delete");
    submit(fd, { method: "POST" });
  };

  // NEW: Toast Markup
  const toastMarkup = activeToast ? (
    <Toast content="Booking updated successfully" onDismiss={toggleToast} />
  ) : null;

  return (
    // NEW: Wrapped in Frame for Toast support
    <Frame>
      <Page
        fullWidth
        title={`Edit Booking ${booking?.id}`}
        backAction={{ content: "Bookings", url: "/app/bookings" }}
        secondaryActions={[
          {
            content: "Delete",
            icon: DeleteIcon,
            destructive: true,
            onAction: () => setDeleteModalOpen(true),
          },
        ]}
      >
        <Layout>
          <Layout.Section variant="oneHalf">
            {actionData?.status === "error" && (
              <Banner tone="critical" title="Error updating booking">
                <p>{actionData.message}</p>
              </Banner>
            )}
            <Card>
              <FormLayout>
                <FormLayout.Group>
                  <TextField
                    label="Job Name"
                    value={form.jobName}
                    onChange={(v) => handleFormChange("jobName", v)}
                    autoComplete="off"
                    error={errors.jobName}
                    requiredIndicator
                  />
                  <TextField
                    label="Job Number"
                    value={form.jobNumber}
                    onChange={(v) => handleFormChange("jobNumber", v)}
                    autoComplete="off"
                    error={errors.jobNumber}
                    requiredIndicator
                  />
                </FormLayout.Group>

                <Select
                  label="Company Name"
                  options={COMPANY_OPTIONS}
                  value={form.company}
                  onChange={(v) => handleFormChange("company", v)}
                  error={errors.company}
                  requiredIndicator
                />

                <TextField
                  label="Address"
                  value={form.addressline1}
                  onChange={(v) => handleFormChange("addressline1", v)}
                  autoComplete="street-address"
                  error={errors.addressline1}
                  requiredIndicator={form.fulfilmentType !== "Depot Pick Up"}
                />

                <FormLayout.Group condensed>
                  <Select
                    label="Assembly Type"
                    options={ASSEMBLY_OPTIONS}
                    value={form.assemblyType}
                    onChange={(v) => handleFormChange("assemblyType", v)}
                    error={errors.assemblyType}
                    requiredIndicator
                  />
                  <Select
                    label="Fulfilment Type"
                    options={FULFILMENT_OPTIONS}
                    value={form.fulfilmentType}
                    onChange={(v) => handleFormChange("fulfilmentType", v)}
                    error={errors.fulfilmentType}
                    requiredIndicator
                  />
                </FormLayout.Group>

                {form.fulfilmentType === "Depot Pick Up" && (
                  <Select
                    label="Depot Location"
                    options={depotOptions}
                    value={form.depotId}
                    onChange={(v) => handleFormChange("depotId", v)}
                    error={errors.depotId}
                    requiredIndicator
                  />
                )}
              </FormLayout>
            </Card>
          </Layout.Section>

          <Layout.Section variant="oneThird">
            <Card>
              <BlockStack gap={"400"}>
                <TextField
                  label="Notes"
                  value={form.notes}
                  onChange={(v) => handleFormChange("notes", v)}
                  multiline={3}
                  autoComplete="off"
                />
                <div>
                  <TextField
                    label="Earliest Date"
                    value={selectedDate.toLocaleDateString()}
                    prefix={<Icon source={CalendarIcon} />}
                    onFocus={() => setShowDatePicker(true)}
                    autoComplete="off"
                    error={errors.availableDate}
                    requiredIndicator
                  />
                  {showDatePicker && (
                    <div style={{ marginTop: "10px" }}>
                      <Card>
                        <DatePicker
                          disableDatesBefore={today}
                          month={selectedDate.getMonth()}
                          year={selectedDate.getFullYear()}
                          onChange={handleDateChange}
                          selected={selectedDate}
                        />
                      </Card>
                    </div>
                  )}
                </div>

                <Checkbox
                  label="Booking Made"
                  checked={form.isBookingMade === "true"}
                  onChange={(checked) =>
                    handleFormChange("isBookingMade", checked ? "true" : "false")
                  }
                  helpText="Has the booking been confirmed with the carrier?"
                />
                {form.isBookingMade === "true" && (
                  <>
                    <TextField
                      label="Tracking Number"
                      value={form.tracking_number}
                      onChange={(v) => handleFormChange("tracking_number", v)}
                      autoComplete="off"
                    />
                    <BlockStack gap="200">
                      <Text>Connote File</Text>
                      <DropZone allowMultiple={false} onDrop={handleDropZoneDrop}>
                        {file ? (
                          <BlockStack alignment="center">
                            <Thumbnail size="small" source={NoteIcon} alt="New File" />
                            <Text>{file.name}</Text>
                          </BlockStack>
                        ) : form.connote_file ? (
                          <BlockStack alignment="center">
                            <Text>Current: {form.connote_file}</Text>
                          </BlockStack>
                        ) : (
                          <DropZone.FileUpload actionHint="Upload PDF or Image" />
                        )}
                      </DropZone>
                    </BlockStack>
                  </>
                )}
              </BlockStack>
            </Card>
          </Layout.Section>

          <Layout.Section variant="fullWidth">
          <div style={{marginBottom:'2%'}}>
          <ButtonGroup>
                <Button variant="primary" icon={SaveIcon} onClick={handleSave} loading={isSaving}>
              {isSaving ? "Saving..." : "Update"} Booking 
            </Button>
            {
              booking?.order?.id &&  <Button variant="secondary" icon={UndoIcon} url={`/app/orderinfo/${booking.order.id}`}>Back To Order</Button>
            }
          </ButtonGroup>
           
          </div>
          </Layout.Section>
        </Layout>

        <Modal
          open={deleteModalOpen}
          onClose={() => setDeleteModalOpen(false)}
          title="Delete Booking"
          primaryAction={{
            content: isDeleting ? "Deleting..." : "Delete",
            destructive: true,
            onAction: handleDelete,
            disabled: isDeleting,
          }}
          secondaryActions={[
            {
              content: "Cancel",
              onAction: () => setDeleteModalOpen(false),
            },
          ]}
        >
          <Modal.Section>
            <Text>
              Are you sure you want to delete the booking for{" "}
              <strong>
                {form.company} - {form.jobName}
              </strong>
              ? This action cannot be undone.
            </Text>
          </Modal.Section>
        </Modal>
        {toastMarkup}
      </Page>
    </Frame>
  );
}