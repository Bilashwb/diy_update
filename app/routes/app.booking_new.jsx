import { useState, useCallback, useEffect } from "react";
import { json, redirect } from "@remix-run/node";
import { useActionData, useSubmit, useNavigation, useLoaderData } from "@remix-run/react";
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
  Banner,
  Button,
  InlineStack,
} from "@shopify/polaris";
import { CalendarIcon, NoteIcon, SaveIcon, UndoIcon } from "@shopify/polaris-icons";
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

// --- HELPER: Address Formatter ---
const formatFullDetails = (order, address) => {
  const parts = [
    order.customerName,
    order.company,
    address?.address1,
    address?.address2,
    address?.city,
    address?.state,
    address?.postcode || address?.zip,
    address?.country,
    `Phone ` + order.customerPhone,
  ];

  return parts.filter((part) => part && part.trim() !== "").join(", ");
};

// --- LOADER ---
export const loader = async ({ request }) => {
  await authenticate.admin(request);
  
  const url = new URL(request.url);
  const orderIdParam = url.searchParams.get("orderId");
  let prefillOrder = null;

  if (orderIdParam) {
    const orderId = parseInt(orderIdParam);
    
    if (!isNaN(orderId)) {
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { 
          shippingAddress: true 
        }
      });

      if (order) {
        if (order.bookingId) {
          return redirect(`/app/bookings/${order.bookingId}`);
        }
        
        prefillOrder = {
          id: order.id,
          jobName: order.jobName || "",
          jobNumber: order.jobNumber || "",
          lastDateofBooking: order.lastDateofBooking,
          address: formatFullDetails(order, order.shippingAddress),
        };
      }
    }
  }

  const deports = await prisma.depotLocations.findMany({
    where: { isActive: true },
  });
  return json({ deports, prefillOrder });
};

// --- ACTION ---
export const action = async ({ request }) => {
  await authenticate.admin(request);
  const formData = await request.formData();
  const data = Object.fromEntries(formData);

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
    const newBooking = await prisma.bookings.create({ data: cleanData });

    if (data.linkedOrderId) {
      const orderId = parseInt(data.linkedOrderId);
      if (!isNaN(orderId)) {
        await prisma.order.update({
          where: { id: orderId },
          data: { bookingId: newBooking.id }
        });
      }
    }

    return redirect("/app/bookings");
  } catch (error) {
    return json({ status: "error", message: error.message });
  }
};

// --- COMPONENT ---
export default function CreateBookingPage() {
  const { deports, prefillOrder } = useLoaderData(); 
  const submit = useSubmit();
  const nav = useNavigation();
  const actionData = useActionData();
  const isSaving = nav.state === "submitting";
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // State
  const [form, setForm] = useState({
    company: "", 
    jobName: prefillOrder?.jobName || "", 
    jobNumber: prefillOrder?.jobNumber || "", 
    addressline1: prefillOrder?.address || "",
    assemblyType: "",
    fulfilmentType: "",
    depotId: "", 
    availableDate: new Date().toISOString(),
    notes: "",
    isBookingMade: "false",
    tracking_number: "",
    connote_file: "",
  });

  const [selectedDate, setSelectedDate] = useState(new Date());
  
  // --- CHANGED: Separate state for the Month/Year view ---
  const [{ month, year }, setDate] = useState({
    month: selectedDate.getMonth(),
    year: selectedDate.getFullYear(),
  });
  // -------------------------------------------------------

  const [file, setFile] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [errors, setErrors] = useState({});

  const depotOptions = [
    { label: "Select a Depot Location...", value: "" },
    ...deports.map((depot) => ({
      label: `${depot.name} (${depot.suburb}, ${depot.state})`,
      value: String(depot.id),
    })),
  ];

  const maxBookingDate = prefillOrder?.lastDateofBooking 
    ? new Date(prefillOrder.lastDateofBooking) 
    : undefined;

  // --- CHANGED: Handler for Month Navigation ---
  const handleMonthChange = useCallback(
    (month, year) => setDate({ month, year }),
    [],
  );
  // ---------------------------------------------

  const handleFormChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: null }));
  };

  const handleDateChange = ({ start }) => {
    setSelectedDate(start);
    // Also update the view to match selection (optional but good UI)
    setDate({ month: start.getMonth(), year: start.getFullYear() });
    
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
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    
    if (prefillOrder?.id) {
        fd.append("linkedOrderId", prefillOrder.id);
    }

    if (file) fd.append("connote_file_upload", file);
    submit(fd, { method: "POST", encType: "multipart/form-data" });
  };

  return (
    <Page fullWidth title="Create Booking" backAction={{ content: "Bookings", url: "/app/bookings" }}>
      <Layout>
        {prefillOrder && (
          <Layout.Section variant="fullWidth">
            <Banner tone="info">
               Creating booking for Order #{prefillOrder.jobNumber || "Unknown"}
            </Banner>
          </Layout.Section>
        )}

        <Layout.Section variant="oneHalf">
          {actionData?.status === "error" && (
            <Banner tone="critical" title="Error creating booking">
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
                helpText={prefillOrder ? "Auto-filled from Order Details + Shipping Address" : ""}
                multiline={3} 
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
            <BlockStack gap={"600"}>
              <div>
                <TextField
                  label="Earliest Date"
                  value={maxBookingDate}
                  prefix={<Icon source={CalendarIcon} />}
                  onFocus={() => setShowDatePicker(true)}
                  autoComplete="off"
                  error={errors.availableDate}
                  requiredIndicator
                />
                <div>
                  {showDatePicker && (
                    <div style={{ marginTop: "10px" }}>
                      <Card>
                        
                        <DatePicker
                        disableDatesAfter={maxBookingDate}
                          disableDatesBefore={today}
                          month={month} 
                          year={year}
                          onMonthChange={handleMonthChange}
                          onChange={handleDateChange}
                          selected={selectedDate}
                        />
                      </Card>
                    </div>
                  )}
                </div>

                <TextField
                  label="Notes"
                  value={form.notes}
                  onChange={(v) => handleFormChange("notes", v)}
                  multiline={3}
                  autoComplete="off"
                />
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
           <InlineStack gap={"200"}>
            <Button icon={UndoIcon} url="/app/bookings">
              Cancel
            </Button>
            <Button
              icon={SaveIcon}
              onClick={handleSave}
              variant="primary"
              loading={isSaving}
            >
              {isSaving ? "Saving..." : "Create"} Book
            </Button>
          </InlineStack>
         </div>
        </Layout.Section>
      </Layout>
    </Page>
  );
}