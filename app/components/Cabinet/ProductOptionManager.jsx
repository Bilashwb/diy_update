import React, { useState, useCallback, useEffect } from "react";
import {
  Button,
  Card,
  InlineStack,
  Text,
  Modal,
  TextField,
  Select,
  BlockStack,
  Box,
  Divider,
  Checkbox,
  ResourceList,
  ResourceItem,
  Badge,
  Spinner,
  Banner,
} from "@shopify/polaris";
import { PlusIcon, DeleteIcon, EditIcon } from "@shopify/polaris-icons";

// --- Configuration ---
const API_ENDPOINT = "/api/product-options"; // Matches the route created in Part 1

const typeOptions = [
  { label: "Select (Dropdown)", value: "Select (Dropdown)" },
  { label: "Hinge Side", value: "Hinge Side" },
  { label: "Hinge Brand", value: "Hinge Brand" },
  { label: "Runner Brand", value: "Runner Brand" },
  { label: "Text Input", value: "Text Input" },
  { label: "Text Area", value: "Text Area" },
  { label: "File Upload", value: "File Upload" },
  { label: "Brand/Model/Attachment", value: "Brand/Model/Attachment" },
  { label: "Product Card Sentence", value: "Product Card Sentence" },
  { label: "Plastic Legs", value: "Plastic Legs" },
];

const INITIAL_FORM_STATE = {
  id: null,
  internalName: "",
  displayName: "",
  optionType: "Select (Dropdown)",
  description: "",
  configDisplayType: "Buttons", // Maps to DB: displayStyle
  configFirstOption: "", // Hinge Side Logic
  configFirstOptionPrice: "0",
  configSecondOption: "", // Hinge Side Logic
  configSecondOptionPrice: "0",
  configValues: [{ label: "", price: "0" }], // General Logic
  required: false,
  active: true,
};

export default function ProductOptionManager({ productId }) {
  const [options, setOptions] = useState([]); // Local state of DB options
  const [loading, setLoading] = useState(true);
  const [activeModal, setActiveModal] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM_STATE);
  const [isEditing, setIsEditing] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);

  // --- 1. Load Data ---
  const fetchOptions = useCallback(async () => {
    if (!productId) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_ENDPOINT}?productId=${productId}`);
      const data = await res.json();
      if (res.ok) {
        setOptions(data);
      } else {
        throw new Error(data.error);
      }
    } catch (e) {
      setApiError("Failed to load options");
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    fetchOptions();
  }, [fetchOptions]);

  // --- 2. Data Mappers (DB <-> Form) ---

  // Convert DB Object to Form State
  const mapDbToForm = (dbOption) => {
    const form = {
      id: dbOption.id,
      internalName: dbOption.internalName,
      displayName: dbOption.displayName,
      optionType: dbOption.optionType,
      description: dbOption.description || "",
      configDisplayType: dbOption.displayStyle || "Buttons",
      required: dbOption.required,
      active: dbOption.active,
      // Default lists
      configValues: dbOption.values.map((v) => ({ label: v.label, price: v.price.toString() })),
      // Specific Hinge Side Defaults
      configFirstOption: "",
      configFirstOptionPrice: "0",
      configSecondOption: "",
      configSecondOptionPrice: "0",
    };

    // Special handling for Hinge Side to split values back into specific fields
    if (dbOption.optionType === "Hinge Side" && dbOption.values.length >= 2) {
      form.configFirstOption = dbOption.values[0].label;
      form.configFirstOptionPrice = dbOption.values[0].price.toString();
      form.configSecondOption = dbOption.values[1].label;
      form.configSecondOptionPrice = dbOption.values[1].price.toString();
    }

    return form;
  };

  // Convert Form State to DB Object
  const mapFormToDb = (form) => {
    let finalValues = [];

    if (form.optionType === "Hinge Side") {
      finalValues = [
        { label: form.configFirstOption, price: form.configFirstOptionPrice },
        { label: form.configSecondOption, price: form.configSecondOptionPrice },
      ];
    } else {
      finalValues = form.configValues;
    }

    return {
      internalName: form.internalName,
      displayName: form.displayName,
      optionType: form.optionType,
      description: form.description,
      required: form.required,
      active: form.active,
      displayStyle: form.configDisplayType,
      productId: parseInt(productId),
      values: finalValues, // API will handle creating these
    };
  };

  // --- 3. UI Handlers ---

  const handleAddOption = useCallback(() => {
    setFormData(INITIAL_FORM_STATE);
    setErrors({});
    setIsEditing(false);
    setActiveModal(true);
  }, []);

  const handleEditOption = useCallback((id) => {
    const optionToEdit = options.find((opt) => opt.id === id);
    if (optionToEdit) {
      setFormData(mapDbToForm(optionToEdit));
      setErrors({});
      setIsEditing(true);
      setActiveModal(true);
    }
  }, [options]);

  const handleDeleteOption = useCallback(async (id) => {
    // Optimistic UI update could be done here, but simple await is safer
    const res = await fetch(API_ENDPOINT, {
        method: "DELETE",
        body: JSON.stringify({ id }),
    });

    if (res.ok) {
        setOptions((prev) => prev.filter((opt) => opt.id !== id));
    } else {
        setApiError("Failed to delete option");
    }
  }, []);

  const handleCloseModal = useCallback(() => {
    setActiveModal(false);
    setErrors({});
  }, []);

  const handleFormChange = useCallback((val, id) => {
    setFormData((prev) => ({ ...prev, [id]: val }));
    if (errors[id]) setErrors((prev) => ({ ...prev, [id]: null }));
  }, [errors]);

  const handleToggleChange = useCallback((newChecked, id) => {
    setFormData((prev) => ({ ...prev, [id]: newChecked }));
  }, []);

  // --- Dynamic List Handlers ---
  const handleDynamicValueChange = (index, field, val) => {
    const newValues = [...formData.configValues];
    newValues[index][field] = val;
    setFormData((prev) => ({ ...prev, configValues: newValues }));
    if (errors.configValues) setErrors((prev) => ({ ...prev, configValues: null }));
  };

  const handleAddValueRow = () => {
    setFormData((prev) => ({
      ...prev,
      configValues: [...prev.configValues, { label: "", price: "0" }],
    }));
  };

  const handleRemoveValueRow = (index) => {
    const newValues = formData.configValues.filter((_, i) => i !== index);
    setFormData((prev) => ({ ...prev, configValues: newValues }));
  };

  // --- Validation ---
  const validate = () => {
    const newErrors = {};
    if (!formData.internalName.trim()) newErrors.internalName = "Internal Name is required";
    if (!formData.displayName.trim()) newErrors.displayName = "Display Name is required";

    if (formData.optionType === "Hinge Side") {
      if (!formData.configFirstOption.trim()) newErrors.configFirstOption = "Label required";
      if (!formData.configSecondOption.trim()) newErrors.configSecondOption = "Label required";
    }

    const listTypes = ["Select (Dropdown)", "Hinge Brand", "Runner Brand", "Brand/Model/Attachment", "Plastic Legs"];
    if (listTypes.includes(formData.optionType)) {
      if (formData.configValues.some((val) => !val.label.trim())) {
        newErrors.configValues = "All value names are required";
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // --- Save Logic (API Call) ---
  const handleSave = useCallback(async () => {
    if (!validate()) return;
    setLoading(true);

    const payload = mapFormToDb(formData);
    const method = isEditing ? "PUT" : "POST";
    const body = isEditing ? { id: formData.id, ...payload } : payload;

    try {
        const res = await fetch(API_ENDPOINT, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });

        const savedOption = await res.json();

        if (res.ok) {
            if (isEditing) {
                setOptions((prev) => prev.map((opt) => (opt.id === savedOption.id ? savedOption : opt)));
            } else {
                setOptions((prev) => [...prev, savedOption]);
            }
            handleCloseModal();
        } else {
            setErrors({ form: savedOption.error || "Failed to save" });
        }
    } catch (e) {
        setErrors({ form: "Network error occurred" });
    } finally {
        setLoading(false);
    }
  }, [formData, isEditing, handleCloseModal, productId]);

  // --- Render Helpers ---
  const renderSpecificConfig = () => {
    switch (formData.optionType) {
      case "Hinge Side":
        return (
          <BlockStack gap="400">
            <Text as="h3" variant="headingSm">
              Hinge Side Configuration
            </Text>
            <Box padding="400" borderColor="border" borderWidth="025" borderRadius="200">
              <BlockStack gap="400">
                <Select
                  label="Display Type"
                  options={[{ label: "Buttons", value: "Buttons" }, { label: "Radio", value: "Radio" }]}
                  onChange={handleFormChange}
                  value={formData.configDisplayType}
                  id="configDisplayType"
                />
                <InlineStack gap="300">
                  <TextField
                    label="First Option"
                    value={formData.configFirstOption}
                    onChange={handleFormChange}
                    id="configFirstOption"
                    error={errors.configFirstOption}
                    autoComplete="off"
                  />
                  <div style={{ width: "100px" }}>
                    <TextField
                      label="Price"
                      type="number"
                      value={formData.configFirstOptionPrice}
                      onChange={handleFormChange}
                      id="configFirstOptionPrice"
                      prefix="$"
                      autoComplete="off"
                    />
                  </div>
                </InlineStack>
                <InlineStack gap="300">
                  <TextField
                    label="Second Option"
                    value={formData.configSecondOption}
                    onChange={handleFormChange}
                    id="configSecondOption"
                    error={errors.configSecondOption}
                    autoComplete="off"
                  />
                  <div style={{ width: "100px" }}>
                    <TextField
                      label="Price"
                      type="number"
                      value={formData.configSecondOptionPrice}
                      onChange={handleFormChange}
                      id="configSecondOptionPrice"
                      prefix="$"
                      autoComplete="off"
                    />
                  </div>
                </InlineStack>
              </BlockStack>
            </Box>
          </BlockStack>
        );
      case "Select (Dropdown)":
      case "Hinge Brand":
      case "Runner Brand":
      case "Brand/Model/Attachment":
      case "Plastic Legs":
        return (
          <BlockStack gap="400">
            <InlineStack align="space-between">
              <Text as="h3" variant="headingSm">
                Option Values
              </Text>
              <Button size="slim" onClick={handleAddValueRow} icon={PlusIcon}>
                Add
              </Button>
            </InlineStack>
            <Box padding="400" borderColor="border" borderWidth="025" borderRadius="200">
              <BlockStack gap="300">
                {formData.configValues.map((item, index) => (
                  <InlineStack key={index} gap="300" align="start" blockAlign="end">
                    <div style={{ flex: 1 }}>
                      <TextField
                        value={item.label}
                        onChange={(val) => handleDynamicValueChange(index, "label", val)}
                        placeholder="Value"
                        autoComplete="off"
                      />
                    </div>
                    <div style={{ width: "100px" }}>
                      <TextField
                        type="number"
                        value={item.price}
                        onChange={(val) => handleDynamicValueChange(index, "price", val)}
                        prefix="$"
                        autoComplete="off"
                      />
                    </div>
                    <Button
                      icon={DeleteIcon}
                      tone="critical"
                      onClick={() => handleRemoveValueRow(index)}
                      disabled={formData.configValues.length === 1}
                    />
                  </InlineStack>
                ))}
                {errors.configValues && <Text tone="critical">{errors.configValues}</Text>}
              </BlockStack>
            </Box>
          </BlockStack>
        );
      default:
        return (
          <Box background="bg-surface-secondary" padding="300" borderRadius="200">
            <Text tone="subdued">User Input Field (No preset values)</Text>
          </Box>
        );
    }
  };

  if (!productId) return <Banner tone="critical">Product ID is missing.</Banner>;

  return (
 <Card>
     <BlockStack gap="200">
      {apiError && <Banner tone="critical" onDismiss={() => setApiError(null)}>{apiError}</Banner>}
      <InlineStack align="space-between">
          <div>
              <Text as="h6" variant="headingMd">
              Product Options
            </Text>
             
          </div>
            <Button variant="primary" icon={PlusIcon} onClick={handleAddOption} disabled={loading}>
              Add Option
            </Button>
          </InlineStack>
 <Text tone="subdued">Configure custom options (Dropdowns, Hinges, etc).</Text>

      {loading && options.length === 0 ? (
        <Box padding="400"><InlineStack align="center"><Spinner /></InlineStack></Box>
      ) : (
        options.length > 0 && (
            <Card padding="0">
            <ResourceList
                resourceName={{ singular: "option", plural: "options" }}
                items={options}
                renderItem={(item) => (
                <ResourceItem
                    id={item.id}
                    shortcutActions={[
                    { content: "Edit", icon: EditIcon, onAction: () => handleEditOption(item.id) },
                    { content: "Delete", icon: DeleteIcon, destructive: true, onAction: () => handleDeleteOption(item.id) },
                    ]}
                    persistActions
                >
                    <InlineStack align="space-between">
                    <Text variant="bodyMd" fontWeight="bold">
                        {item.displayName}
                    </Text>
                    <InlineStack gap="200">
                        <Badge tone="info">{item.optionType}</Badge>
                        {item.active ? <Badge tone="success">Active</Badge> : <Badge tone="critical">Inactive</Badge>}
                    </InlineStack>
                    </InlineStack>
                </ResourceItem>
                )}
            />
            </Card>
        )
      )}

      <Modal
        open={activeModal}
        onClose={handleCloseModal}
        title={isEditing ? "Edit Option" : "Add Option"}
        primaryAction={{ content: loading ? "Saving..." : "Save", onAction: handleSave, disabled: loading }}
        secondaryActions={[{ content: "Cancel", onAction: handleCloseModal }]}
      >
        <Modal.Section>
          <BlockStack gap="400">
            {errors.form && <Banner tone="critical">{errors.form}</Banner>}
            <TextField
              label="Internal Name"
              value={formData.internalName}
              onChange={handleFormChange}
              id="internalName"
              error={errors.internalName}
              autoComplete="off"
            />
            <TextField
              label="Display Name"
              value={formData.displayName}
              onChange={handleFormChange}
              id="displayName"
              error={errors.displayName}
              autoComplete="off"
            />
            <Select
              label="Type"
              options={typeOptions}
              onChange={handleFormChange}
              value={formData.optionType}
              id="optionType"
            />
            <TextField
              label="Description"
              value={formData.description}
              onChange={handleFormChange}
              id="description"
              multiline={2}
              autoComplete="off"
            />
            <Divider />
            {renderSpecificConfig()}
            <Divider />
            <InlineStack align="space-between">
              <Checkbox label="Required" checked={formData.required} onChange={handleToggleChange} id="required" />
              <Checkbox label="Active" checked={formData.active} onChange={handleToggleChange} id="active" />
            </InlineStack>
          </BlockStack>
        </Modal.Section>
      </Modal>
    </BlockStack>
 </Card>
  );
}