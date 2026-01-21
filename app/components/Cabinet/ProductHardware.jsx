import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  BlockStack,
  Button,
  Card,
  InlineStack,
  Text,
  TextField,
  Select,
  Box,
  InlineGrid,
  Divider,
  Badge,
  Tooltip,
  Spinner,
  Banner,
  InlineError,
  Collapsible,
  Icon
} from '@shopify/polaris';
import { 
  PlusIcon, 
  DeleteIcon, 
  SaveIcon,
  AlertCircleIcon,
  ChevronDownIcon,
  ChevronUpIcon
} from '@shopify/polaris-icons';

const API_ENDPOINT = "/api/product-hardware";

const CALC_METHODS = [
  { label: 'Custom Quantity', value: 'fixed' },
  { label: 'Per Drawer', value: 'per_drawer' },
  { label: 'Per Cabinet', value: 'per_cabinet' },
  { label: 'Per Door', value: 'per_door' },
];

export default function ProductHardware({ hardwareTypes = [], hardwareProducts = [], hardwareBrands = [], productId }) {
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState(null);
  
  // Validation State
  const [validationErrors, setValidationErrors] = useState({});

  const [requirements, setRequirements] = useState([]);

  // --- 1. Load Data ---
  useEffect(() => {
    if (!productId) return;
    
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_ENDPOINT}?productId=${productId}`);
        const data = await res.json();
        
        if (res.ok) {
          const mapped = data.map(item => ({
            id: item.id,
            htypeId: String(item.hardwareTypeId),
            method: item.calcMethod,
            quantity: String(item.quantity),
            notes: item.notes || '',
            expanded: false,
            brandOptions: item.options.map(opt => ({
              id: opt.id,
              brandId: String(opt.brandId),
              productId: String(opt.hardwareProductId)
            }))
          }));
          setRequirements(mapped);
        } else {
          setApiError("Failed to load hardware configuration");
        }
      } catch (e) {
        setApiError("Network error loading data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [productId]);

  // --- 2. Validation Logic ---
  const validate = () => {
    const newErrors = {};
    let isValid = true;
    
    let requirementsUpdate = [...requirements];
    let stateChanged = false;

    // Sets to track duplicates
    const seenRequirementSignatures = new Set();

    requirements.forEach((req, index) => {
      const reqErrors = {};

      // 1. Basic Field Validation
      if (!req.htypeId) reqErrors.htypeId = "Hardware Type is required";
      if (!req.method) reqErrors.method = "Calculation Method is required";

      const qty = parseFloat(req.quantity);
      if (isNaN(qty) || qty <= 0) reqErrors.quantity = "Quantity must be greater than 0";

      // 2. Requirement Duplicate Check (Type + Method)
      if (req.htypeId && req.method) {
        const signature = `${req.htypeId}-${req.method}`;
        if (seenRequirementSignatures.has(signature)) {
            reqErrors.duplicate = "This Hardware Type & Method combination already exists.";
        }
        seenRequirementSignatures.add(signature);
      }

      // 3. Option Validation (At least one + No Duplicates)
      const validOptions = req.brandOptions.filter(opt => opt.brandId && opt.productId);
      
      if (validOptions.length === 0) {
        reqErrors.brandOptions = "At least one valid Brand & Product option is required";
      } else {
         // Check for Duplicate Options (Brand + Product) inside this requirement
         const seenOptionSignatures = new Set();
         let hasDuplicateOption = false;
         
         req.brandOptions.forEach(opt => {
             if (opt.brandId && opt.productId) {
                 const optSig = `${opt.brandId}-${opt.productId}`;
                 if (seenOptionSignatures.has(optSig)) {
                     hasDuplicateOption = true;
                 }
                 seenOptionSignatures.add(optSig);
             }
         });

         if (hasDuplicateOption) {
             reqErrors.brandOptions = "Duplicate Brand & Product combinations are not allowed.";
         }
      }

      if (Object.keys(reqErrors).length > 0) {
        newErrors[req.id] = reqErrors;
        isValid = false;
        
        // Auto-expand on error
        if (!req.expanded) {
            requirementsUpdate[index] = { ...req, expanded: true };
            stateChanged = true;
        }
      }
    });

    if (stateChanged) {
        setRequirements(requirementsUpdate);
    }

    setValidationErrors(newErrors);
    return isValid;
  };

  // --- 3. Save Data ---
  const handleSave = async () => {
    if (!validate()) {
      setApiError("Please fix the errors highlighted below.");
      return;
    }

    setSaving(true);
    setApiError(null);

    try {
      const res = await fetch(API_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          requirements
        }),
      });

      const result = await res.json();

      if (res.ok) {
        setValidationErrors({});
      } else {
        setApiError(result.error || "Failed to save");
      }
    } catch (e) {
      setApiError("Network error saving data");
    } finally {
      setSaving(false);
    }
  };

  // --- Helpers ---
  const getTypeName = (id) => {
    const type = hardwareTypes.find(t => String(t.id) === String(id));
    return type ? type.name : 'Hardware';
  };

  const getAvailableBrandsForType = useCallback((typeId) => {
    if (!typeId) return [];
    const validProducts = hardwareProducts.filter(p => String(p.htypeId) === String(typeId));
    const validBrandIds = [...new Set(validProducts.map(p => p.brandId))];
    return hardwareBrands.filter(b => validBrandIds.includes(b.id));
  }, [hardwareProducts, hardwareBrands]);

  const getAvailableProducts = useCallback((typeId, brandId) => {
    if (!typeId || !brandId) return [];
    return hardwareProducts.filter(p => 
      String(p.htypeId) === String(typeId) && 
      String(p.brandId) === String(brandId)
    );
  }, [hardwareProducts]);

  // --- Handlers ---
  const toggleRequirement = (reqId) => {
    setRequirements(prev => prev.map(r => 
        r.id === reqId ? { ...r, expanded: !r.expanded } : r
    ));
  };

  const clearError = (reqId, field) => {
    if (validationErrors[reqId] && validationErrors[reqId][field]) {
      setValidationErrors(prev => ({
        ...prev,
        [reqId]: { ...prev[reqId], [field]: null }
      }));
    }
    // Also clear duplicate error if type or method changes
    if (field === 'htypeId' || field === 'method') {
         if (validationErrors[reqId] && validationErrors[reqId]['duplicate']) {
            setValidationErrors(prev => ({
                ...prev,
                [reqId]: { ...prev[reqId], duplicate: null }
            }));
         }
    }
  };

  const addRequirement = () => {
      setRequirements(prev => [
        ...prev,
        {
          id: `temp_${Date.now()}`,
          htypeId: '',
          method: 'fixed',
          quantity: '1',
          notes: '',
          expanded: true,
          brandOptions: [{ id: `opt_${Date.now()}`, brandId: '', productId: '' }]
        }
      ]);
  };

  const removeRequirement = (reqId) => {
      setRequirements(prev => prev.filter(r => r.id !== reqId));
      const newErrors = { ...validationErrors };
      delete newErrors[reqId];
      setValidationErrors(newErrors);
  };

  const updateRequirement = (reqId, field, value) => {
      setRequirements(prev => prev.map(r => 
        r.id === reqId ? { ...r, [field]: value } : r
      ));
      clearError(reqId, field);
  };

  const addBrandOption = (reqId) => {
      setRequirements(prev => prev.map(r => {
        if (r.id !== reqId) return r;
        return {
          ...r,
          brandOptions: [...r.brandOptions, { id: `opt_${Date.now()}`, brandId: '', productId: '' }]
        };
      }));
  };

  const removeBrandOption = (reqId, optionId) => {
      setRequirements(prev => prev.map(r => {
        if (r.id !== reqId) return r;
        return {
          ...r,
          brandOptions: r.brandOptions.filter(opt => opt.id !== optionId)
        };
      }));
  };

  const updateBrandOption = (reqId, optionId, field, value) => {
      setRequirements(prev => prev.map(r => {
        if (r.id !== reqId) return r;
        const newOptions = r.brandOptions.map(opt => {
          if (opt.id !== optionId) return opt;
          if (field === 'brandId') return { ...opt, brandId: value, productId: '' };
          return { ...opt, [field]: value };
        });
        return { ...r, brandOptions: newOptions };
      }));
      clearError(reqId, 'brandOptions');
  };

  const typeOptions = useMemo(() => [
    { label: 'Select Type', value: '' },
    ...hardwareTypes.map(t => ({ label: t.name, value: String(t.id) }))
  ], [hardwareTypes]);

  if (!productId) return <Banner tone="critical">Product ID missing</Banner>;

  return (
   <Card>
     <BlockStack gap="600">
      {apiError && <Banner tone="critical" onDismiss={() => setApiError(null)}>{apiError}</Banner>}

      {/* Header */}
      <InlineStack align="space-between" blockAlign="center">
         <Text variant="headingLg" as="h2">Hardware Requirements</Text>
         <Button icon={PlusIcon} variant='primary' onClick={addRequirement}>Add Requirement</Button>
      </InlineStack>

      {loading ? (
         <Box padding="800"><InlineStack align="center"><Spinner size="large" /></InlineStack></Box>
      ) : (
        <BlockStack gap="400">
          {requirements.map((req, index) => {
            const typeName = getTypeName(req.htypeId);
            const validBrands = getAvailableBrandsForType(req.htypeId);
            const errors = validationErrors[req.id] || {};
            
            const brandSelectOptions = [
                { label: 'Select brand', value: '' },
                ...validBrands.map(b => ({ label: b.name, value: String(b.id) }))
            ];

            return (
              <Card key={req.id} padding="0"> 
                 {/* Clickable Header Area */}
                 <div 
                    onClick={() => toggleRequirement(req.id)} 
                    style={{ cursor: 'pointer', borderBottom: req.expanded ? '1px solid #e1e3e5' : 'none' }}
                 >
                    <Box padding="400">
                        <InlineStack align="space-between" blockAlign="center">
                            <InlineStack gap="300" blockAlign="center">
                                <Icon source={req.expanded ? ChevronUpIcon : ChevronDownIcon} tone="base"/>
                                <Text variant="headingMd" as="h3">Requirement #{index + 1}</Text>
                                
                                {req.htypeId && <Badge tone="info">{typeName}</Badge>}
                                {!req.expanded && req.quantity && <Badge tone="new">{req.quantity}x</Badge>}
                                {Object.keys(errors).length > 0 && <Badge tone="critical" icon={AlertCircleIcon}>Error</Badge>}
                            </InlineStack>
                            
                            <div onClick={(e) => e.stopPropagation()}>
                                <Tooltip content="Remove Requirement">
                                    <Button variant="plain" tone="critical" icon={DeleteIcon} onClick={() => removeRequirement(req.id)} />
                                </Tooltip>
                            </div>
                        </InlineStack>
                    </Box>
                 </div>

                {/* Collapsible Content */}
                <Collapsible open={req.expanded} id={`collapse-${req.id}`}>
                    <Box padding="400">
                        <BlockStack gap="400">
                        
                        {/* 1. DUPLICATE ERROR BANNER */}
                        {errors.duplicate && (
                            <Banner tone="critical" title="Duplicate Requirement">
                                <p>{errors.duplicate}</p>
                            </Banner>
                        )}

                        {/* Main Inputs */}
                        <InlineGrid columns={4} gap="400">
                            <Select
                                label="Hardware Type"
                                options={typeOptions}
                                value={req.htypeId}
                                onChange={(val) => updateRequirement(req.id, 'htypeId', val)}
                                placeholder="Select type..."
                                error={errors.htypeId}
                            />
                            <Select
                                label="Calculation Method"
                                options={CALC_METHODS}
                                value={req.method}
                                onChange={(val) => updateRequirement(req.id, 'method', val)}
                                error={errors.method}
                            />
                            <TextField
                                label="Quantity"
                                type="number"
                                value={req.quantity}
                                onChange={(val) => updateRequirement(req.id, 'quantity', val)}
                                autoComplete="off"
                                error={errors.quantity}
                            />
                            <TextField
                                multiline={2}
                                label="Notes (Optional)"
                                placeholder="e.g., European hinges, soft-close"
                                value={req.notes}
                                onChange={(val) => updateRequirement(req.id, 'notes', val)}
                                autoComplete="off"
                            />
                        </InlineGrid>

                        <Divider />

                        {/* Available Brand Options Section */}
                        <BlockStack gap="300">
                            <InlineStack align="space-between" blockAlign="center">
                                <Text variant="bodyMd" fontWeight="semibold">Available Brand Options</Text>
                                <Button size="slim" variant="plain" icon={PlusIcon} onClick={() => addBrandOption(req.id)}>Add Brand Option</Button>
                            </InlineStack>

                            {/* Option Errors */}
                            {errors.brandOptions && (
                                <InlineError message={errors.brandOptions} fieldID={`brand-error-${req.id}`} />
                            )}

                            {req.brandOptions.map((opt) => {
                                const validProducts = getAvailableProducts(req.htypeId, opt.brandId);
                                const productOptions = [
                                    { label: 'Select product', value: '' },
                                    ...validProducts.map(p => ({ label: `${p.name} ($${p.price})`, value: String(p.id) }))
                                ];

                                return (
                                    <Box 
                                        key={opt.id} 
                                        borderWidth="025" 
                                        borderColor={errors.brandOptions ? "border-critical" : "border"} 
                                        borderRadius="200" 
                                        padding="300"
                                    >
                                        <InlineGrid columns={3} gap="300" alignItems="center">
                                            <Select
                                                labelHidden
                                                label="Select Brand"
                                                options={brandSelectOptions}
                                                value={opt.brandId}
                                                onChange={(val) => updateBrandOption(req.id, opt.id, 'brandId', val)}
                                                disabled={!req.htypeId}
                                                placeholder="Select brand"
                                            />
                                            <Select
                                                labelHidden
                                                label="Select Product"
                                                options={productOptions}
                                                value={opt.productId}
                                                onChange={(val) => updateBrandOption(req.id, opt.id, 'productId', val)}
                                                disabled={!opt.brandId}
                                                placeholder="Select product"
                                            />
                                            <Button 
                                                icon={DeleteIcon} 
                                                tone="critical" 
                                                variant="plain" 
                                                onClick={() => removeBrandOption(req.id, opt.id)} 
                                            />
                                        </InlineGrid>
                                    </Box>
                                );
                            })}
                            
                            {req.brandOptions.length === 0 && !errors.brandOptions && (
                                <Text tone="subdued" variant="bodySm">No brand options added. Please add at least one.</Text>
                            )}
                        </BlockStack>
                        </BlockStack>
                    </Box>
                </Collapsible>
              </Card>
            );
          })}
          
          {requirements.length === 0 && (
              <Box padding="400" textAlign="center">
                  <Text tone="subdued">No hardware requirements added yet.</Text>
              </Box>
          )}

          <Divider />
          
          {/* Bottom Action Bar */}
          <Box paddingBlockStart="400">
            <InlineStack align="end">
                <Button 
                    variant="primary" 
                    size="large" 
                    icon={SaveIcon} 
                    onClick={handleSave} 
                    loading={saving}
                >
                    Save Configuration
                </Button>
            </InlineStack>
          </Box>
        </BlockStack>
      )}
    </BlockStack>
   </Card>
  );
}