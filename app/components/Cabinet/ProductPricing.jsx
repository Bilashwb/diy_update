import React, { useState, useCallback, useEffect } from 'react';
import {
  BlockStack,
  Button,
  Card,
  InlineStack,
  Text,
  Modal,
  TextField,
  FormLayout,
  Checkbox,
  ResourceList,
  ResourceItem,
  Box,
  Badge,
  ActionList,
  Icon,
  Spinner,
  Banner
} from '@shopify/polaris';
import { PlusIcon, DeleteIcon, MagicIcon } from '@shopify/polaris-icons';

const API_ENDPOINT = "/api/product-components";

export default function ProductPricing({ pricing, cabinetStyle, productId }) {
  // --- Dynamic Variable Logic (FIXED) ---
  let rawVariables = [];
  const db_formulas = pricing ? pricing.map(item => item.slug) : [];
  
  // defined base variables without duplicates
  const commonVars = ['quantity', 'door_cost', 'color_cost', 'finish_cost'];

  if (cabinetStyle === 'Corner') {
    rawVariables = ['left_width', 'right_width', 'height', 'left_depth', 'right_depth']
      .concat(db_formulas)
      .concat(commonVars);
  } else {
    rawVariables = ['width', 'height', 'depth']
      .concat(db_formulas)
      .concat(commonVars);
  }

  // FIX: Filter empty strings, Remove duplicates, and Sort by length (Longest first)
  const ALLOWED_VARIABLES = [...new Set(rawVariables)]
    .filter(v => v && v.trim() !== '') 
    .sort((a, b) => b.length - a.length);

  // --- State Management ---
  const [loading, setLoading] = useState(true);
  const [components, setComponents] = useState([]);
  const [apiError, setApiError] = useState(null);
  
  const [active, setActive] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Validation States
  const [formulaError, setFormulaError] = useState('');
  const [nameError, setNameError] = useState('');

  // Suggestion States
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    quantity: '1',
    formula: '',
    isDoor: false,
    isHardware: false,
  });

  // --- API Handlers ---

  const fetchComponents = useCallback(async () => {
    if (!productId) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_ENDPOINT}?productId=${productId}`);
      const data = await res.json();
      if (res.ok) {
        // Map DB fields to UI fields
        const mappedData = data.map(item => ({
            id: item.id,
            name: item.title,
            quantity: item.quantity.toString(),
            formula: item.formula || '',
            isDoor: item.is_door,
            isHardware: item.is_hardware
        }));
        setComponents(mappedData);
      } else {
        throw new Error(data.error);
      }
    } catch (e) {
      setApiError("Failed to load components");
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    fetchComponents();
  }, [fetchComponents]);

  // --- Helpers (FIXED) ---

  const validateFormula = (expression) => {
    if (!expression || expression.trim() === '') return "Formula cannot be blank";

    // FIX: Sanitize input (replace non-breaking spaces with normal spaces)
    const cleanExpression = expression.replace(/\u00A0/g, ' ');

    const escapedVars = ALLOWED_VARIABLES.map(v => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const pattern = new RegExp(`^(${escapedVars.join('|')}|[0-9\\s\\+\\-\\*\\/\\(\\)\\.])+$`);

    // 1. Log Regex Failures
    if (!pattern.test(cleanExpression)) {
      console.group("Formula Validation Failed: Invalid Characters");
      console.error("Input:", cleanExpression);
      console.log("Allowed Variables:", ALLOWED_VARIABLES);
      console.groupEnd();
      return `Invalid characters.`;
    }

    // Prepare the test expression (replace vars with '1')
    let testExpression = cleanExpression;
    ALLOWED_VARIABLES.forEach(variable => {
      const regex = new RegExp(variable, 'g');
      testExpression = testExpression.replace(regex, '1');
    });

    try {
      // 2. Try to evaluate
      new Function(`return ${testExpression}`);
    } catch (e) {
      // 3. Log Syntax Failures
      console.group("Formula Validation Failed: Syntax Error");
      console.error("Original Input:", cleanExpression);
      console.warn("Evaluated String (Vars replaced with 1):", testExpression);
      console.error("JS Error Message:", e.message);
      console.groupEnd();
      return "Invalid mathematical formula syntax";
    }

    return null;
  };

  // --- Suggestion Logic ---

  const updateSuggestions = (value) => {
    const match = value.match(/([a-zA-Z]+)$/);
    if (match) {
      const query = match[1].toLowerCase();
      const filtered = ALLOWED_VARIABLES.filter(v => v.startsWith(query));
      if (filtered.length > 0) {
        setSuggestions(filtered);
        setShowSuggestions(true);
        return;
      }
    }
    setShowSuggestions(false);
  };

  const applySuggestion = (variable) => {
    const newValue = formData.formula.replace(/([a-zA-Z]+)$/, variable);
    setFormData(prev => ({ ...prev, formula: newValue }));
    setShowSuggestions(false);
    setFormulaError('');
  };

  // --- Form Handlers ---

  const handleModalChange = useCallback(() => {
    setActive(!active);
    if (active) resetForm();
  }, [active]);

  const resetForm = () => {
    setFormData({ name: '', quantity: '1', formula: '', isDoor: false, isHardware: false });
    setEditingId(null);
    setFormulaError('');
    setNameError('');
    setShowSuggestions(false);
  };

  const handleFieldChange = (value, field) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (field === 'name') setNameError('');
    if (field === 'formula') {
      setFormulaError('');
      updateSuggestions(value);
    }
  };

  const handleSubmit = async () => {
    let hasError = false;

    if (!formData.name || formData.name.trim() === '') {
        setNameError('Part name is required');
        hasError = true;
    }

    const fError = validateFormula(formData.formula);
    if (fError) {
      setFormulaError(fError);
      hasError = true;
    }

    if (hasError) return;

    // --- API SAVE ---
    setLoading(true);
    const method = editingId ? "PUT" : "POST";
    const body = {
        ...formData,
        productId,
        id: editingId // Include ID if editing
    };

    try {
        const res = await fetch(API_ENDPOINT, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });
        
        const savedItem = await res.json();

        if (res.ok) {
            // Map the single saved item back to UI format
            const mappedItem = {
                id: savedItem.id,
                name: savedItem.title,
                quantity: savedItem.quantity.toString(),
                formula: savedItem.formula || '',
                isDoor: savedItem.is_door,
                isHardware: savedItem.is_hardware
            };

            if (editingId) {
                setComponents(prev => prev.map(item => item.id === editingId ? mappedItem : item));
            } else {
                setComponents(prev => [...prev, mappedItem]);
            }
            handleModalChange();
        } else {
            setApiError(savedItem.error || "Failed to save");
        }
    } catch (e) {
        setApiError("Network error");
    } finally {
        setLoading(false);
    }
  };

  const handleEdit = (item) => {
    setFormData(item);
    setEditingId(item.id);
    setActive(true);
  };

  const handleDelete = async (id) => {
    const res = await fetch(API_ENDPOINT, {
        method: "DELETE",
        body: JSON.stringify({ id })
    });

    if (res.ok) {
        setComponents((prev) => prev.filter((item) => item.id !== id));
    } else {
        setApiError("Failed to delete");
    }
  };

  // --- Render ---

  const renderItem = (item) => {
    const { id, name, quantity, formula, isDoor, isHardware } = item;
    return (
      <ResourceItem
        id={id}
        onClick={() => handleEdit(item)}
        accessibilityLabel={`View details for ${name}`}
      >
        <InlineStack align="space-between" blockAlign="center">
          <BlockStack gap="200">
            <Text variant="bodyMd" fontWeight="bold" as="span">
              {name} <Text tone="subdued" as="span">(Qty: {quantity})</Text>
            </Text>
            <Text variant="bodySm" tone="subdued" as="span">Formula: {formula}</Text>
            <InlineStack gap="200">
                {isDoor && <Badge tone="info">Door</Badge>}
                {isHardware && <Badge tone="warning">Hardware</Badge>}
            </InlineStack>
          </BlockStack>
          <Button 
            icon={DeleteIcon} 
            tone="critical" 
            variant="plain" 
            onClick={(e) => { e.stopPropagation(); handleDelete(id); }} 
          />
        </InlineStack>
      </ResourceItem>
    );
  };

  if (!productId) return <Banner tone="critical">Product ID is missing.</Banner>;

  return (
    <BlockStack gap="400">
      {apiError && <Banner tone="critical" onDismiss={() => setApiError(null)}>{apiError}</Banner>}

      <Card>
        <BlockStack gap="400">
          <InlineStack align="space-between" blockAlign="center">
            <BlockStack>
              <Text as="h2" variant="headingMd">Pricing Formulas & Components</Text>
              <Text as="span" tone="subdued">Define the parts that make up this cabinet type</Text>
            </BlockStack>
            <Button icon={PlusIcon} variant="primary" onClick={handleModalChange} disabled={loading}>Add Components</Button>
          </InlineStack>

          {loading && components.length === 0 ? (
             <Box padding="400"><InlineStack align="center"><Spinner /></InlineStack></Box>
          ) : (
             components.length > 0 && (
                <Box paddingBlockStart="400">
                    <ResourceList
                        resourceName={{ singular: 'component', plural: 'components' }}
                        items={components}
                        renderItem={renderItem}
                    />
                </Box>
             )
          )}
        </BlockStack>
      </Card>

      <Modal
        open={active}
        onClose={handleModalChange}
        title={editingId ? "Edit Component" : "Add Cabinet Component"}
        primaryAction={{
          content: loading ? "Saving..." : (editingId ? 'Update Component' : 'Add Component'),
          onAction: handleSubmit,
          disabled: loading
        }}
        secondaryActions={[{ content: 'Cancel', onAction: handleModalChange }]}
      >
        <Modal.Section>
            <BlockStack gap="400"> 
                <FormLayout>
                    <TextField
                        label="Part Name"
                        value={formData.name}
                        onChange={(val) => handleFieldChange(val, 'name')}
                        autoComplete="off"
                        error={nameError}
                    />

                    <TextField
                        label="Quantity"
                        type="number"
                        value={formData.quantity}
                        onChange={(val) => handleFieldChange(val, 'quantity')}
                        autoComplete="off"
                    />

                    {/* Formula Input Block */}
                    <Box position="relative"> 
                      <TextField
                          label="Formula"
                          value={formData.formula}
                          onChange={(val) => handleFieldChange(val, 'formula')}
                          placeholder="width - 30 * height"
                          helpText={`Allowed variables: ${ALLOWED_VARIABLES.join(', ')}`}
                          autoComplete="off"
                          error={formulaError}
                      />
                      
                      {/* Suggestion Dropdown */}
                      {showSuggestions && (
                        <Box 
                          position="absolute" 
                          zIndex="100" 
                          background="bg-surface" 
                          borderColor="border" 
                          borderWidth="025" 
                          borderRadius="200" 
                          shadow="300"
                          width="100%"
                          maxHeight="200px"
                          overflowY="scroll"
                          insetBlockStart="100%" 
                        >
                          <ActionList
                            actionRole="menuitem"
                            items={suggestions.map((suggestion) => ({
                              content: suggestion,
                              prefix: <Icon source={MagicIcon} tone="base" />,
                              onAction: () => applySuggestion(suggestion),
                            }))}
                          />
                        </Box>
                      )}
                    </Box>

                    <InlineStack gap="800" blockAlign="center">
                        <Checkbox
                            label="Is Door"
                            checked={formData.isDoor}
                            onChange={(val) => handleFieldChange(val, 'isDoor')}
                        />
                        <Checkbox
                            label="Is Hardware"
                            checked={formData.isHardware}
                            onChange={(val) => handleFieldChange(val, 'isHardware')}
                        />
                    </InlineStack>
                </FormLayout>
            </BlockStack>
        </Modal.Section>
      </Modal>
    </BlockStack>
  );
}