import { useState, useMemo, useCallback, useEffect } from "react";
import {
  Card,
  Button,
  BlockStack,
  InlineStack,
  Text,
  Box,
  Divider,
  IndexTable,
  Modal,
  FormLayout,
  Select,
  TextField,
  EmptyState,
  Thumbnail,
  useIndexResourceState,
  Spinner,
  Banner
} from "@shopify/polaris";
import { PlusIcon, DeleteIcon, EditIcon, ImageIcon } from '@shopify/polaris-icons';

// Helper to format labels
const formatLabel = (str) => {
  return str.replace(/([A-Z])/g, ' $1').replace(/^./, (str) => str.toUpperCase());
};

export default function ManageQuoteItems({ products, quoteId,readOnly }) {
 
  const [items, setItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(false); // Loading state for list
  const [submitting, setSubmitting] = useState(false); // Loading state for save/delete actions
  
  const [activeModal, setActiveModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});
  const [loadingPrice, setLoadingPrice] = useState(false);

  // --- Form State ---
  const [newItem, setNewItem] = useState({
    productId: "",
    doorStyleId: "",
    colorId: "",
    finishId: "",
    dimensions: {},
    quantity: "1",
    price: "", 
  });

  // --- 0. FETCH ITEMS ON LOAD ---
  const fetchItems = useCallback(async () => {
    if (!quoteId) return;
    setLoadingItems(true);
    try {
      const response = await fetch(`/api/quoteitems/${quoteId}`);
      if (response.ok) {
        const data = await response.json();
        console.log(data)
        // Transform DB data to UI format
        const formattedItems = data.items.map(dbItem => {
            const dimensionString = Object.entries(dbItem.dimensions || {})
                .map(([k, v]) => `${formatLabel(k)}: ${v}`)
                .join(" | ");

            // We need to reconstruct the "raw" state for editing purposes
            const rawState = {
                productId: String(dbItem.productId),
                doorStyleId: String(dbItem.doorStyleId || ""),
                colorId: String(dbItem.colorId || ""),
                finishId: String(dbItem.finishId || ""),
                dimensions: dbItem.dimensions || {},
                quantity: String(dbItem.quantity),
                price: String(dbItem.unitPrice)
            };
            
            // Find image URL from products prop based on ID (Optional/Visual)
            // This logic assumes `products` prop is available to look up the image again
            const prod = products.find(p => p.id === dbItem.productId);
            const ds = prod?.doorStyles?.find(d => d.doorStyle.id === dbItem.doorStyleId)?.doorStyle;
            const img = ds?.image?.src || ds?.image || "";

            return {
                id: dbItem.id, // Keep the real DB ID (Int)
                productName: dbItem.productName,
                doorStyleName: dbItem.doorStyleName,
                doorStyleImage: img,
                colorName: dbItem.colorName,
                finishName: dbItem.finishName,
                dimensionsDisplay: dimensionString,
                quantity: dbItem.quantity,
                unitPrice: dbItem.unitPrice,
                total: dbItem.totalPrice,
                raw: rawState
            };
        });
        setItems(formattedItems);
      }
    } catch (error) {
      console.error("Failed to fetch items", error);
    } finally {
      setLoadingItems(false);
    }
  }, [quoteId, products]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);


  const toggleModal = useCallback(() => {
    setActiveModal((active) => {
        if (active) {
            // Closing modal: Reset editing state
            setEditingId(null);
            setNewItem({
                productId: "", doorStyleId: "", colorId: "", finishId: "", 
                dimensions: {}, quantity: "1", price: "" 
            });
            setErrors({});
            setLoadingPrice(false);
        }
        return !active;
    });
  }, []);

  // --- 1. Get Selected Product ---
  const selectedProduct = useMemo(() => {
    return products.find((p) => String(p.id) === newItem.productId);
  }, [products, newItem.productId]);

  // --- 2. Helper for Config ---
  const getProductDimensions = (product) => {
    if (!product) return null;
    return product.dimensions || product.dimension || product.dimention || null;
  };

  const activeDimensionsConfig = useMemo(() => {
    return getProductDimensions(selectedProduct);
  }, [selectedProduct]);

  // --- Dropdown Options ---
  const productOptions = useMemo(() => {
    return products.map((p) => ({ label: p.title || p.name, value: String(p.id) }));
  }, [products]);

  const doorStyleOptions = useMemo(() => {
    if (!selectedProduct?.doorStyles) return [];
    return selectedProduct.doorStyles.map((ds) => ({
      label: ds.doorStyle.name,
      value: String(ds.doorStyle.id),
    }));
  }, [selectedProduct]);

  const selectedDoorStyle = useMemo(() => {
    if (!selectedProduct) return null;
    const dsRelation = selectedProduct.doorStyles.find(
      (ds) => String(ds.doorStyle.id) === newItem.doorStyleId
    );
    return dsRelation ? dsRelation.doorStyle : null;
  }, [selectedProduct, newItem.doorStyleId]);


  const colorOptions = useMemo(() => {
    if (!selectedDoorStyle?.colors) return [];

    return selectedDoorStyle.colors.map((c) => ({
      value: String(c.id),
      label: (
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            style={{
              width: 20,
              height: 20,
              borderRadius: 4,
              backgroundColor: c.hexcode,
              border: "1px solid #ccc",
            }}
          />
          <span>{c.name}</span>
        </div>
      ),
    }));
  }, [selectedDoorStyle]);

  const finishOptions = useMemo(() => {
    if (!selectedDoorStyle?.finishes) return [];
    return selectedDoorStyle.finishes.map((f) => ({ label: f.name, value: String(f.id) }));
  }, [selectedDoorStyle]);


  // --- Handlers ---
  const handleFieldChange = (value, field) => {
    setNewItem((prev) => {
      const updated = { ...prev, [field]: value };
      
      if (field === 'productId') {
        updated.doorStyleId = "";
        updated.colorId = "";
        updated.finishId = "";
        
        const product = products.find(p => String(p.id) === value);
        const config = getProductDimensions(product);
        
        if (config) {
            const defaultDims = {};
            Object.entries(config).forEach(([key, setting]) => {
                defaultDims[key] = setting.default || "";
            });
            updated.dimensions = defaultDims;
        } else {
            updated.dimensions = { width: "", height: "" };
        }
      }
      
      if (field === 'doorStyleId') {
        updated.colorId = "";
        updated.finishId = "";
      }
      return updated;
    });
  };

  const handleDimensionChange = (value, key) => {
    setNewItem((prev) => ({
      ...prev,
      dimensions: { ...prev.dimensions, [key]: value }
    }));

    if (activeDimensionsConfig && activeDimensionsConfig[key]) {
      const config = activeDimensionsConfig[key];
      const numVal = parseFloat(value);
      let error = null;

      if (!value) error = "Required";
      else if (config.min && numVal < config.min) error = `Min ${config.min}mm`;
      else if (config.max && numVal > config.max) error = `Max ${config.max}mm`;
      
      setErrors(prev => ({ ...prev, [key]: error }));
    }
  };

  // --- API PRICE CALCULATION ---
  useEffect(() => {
    if (
        !newItem.productId || 
        !newItem.doorStyleId || 
        !newItem.colorId || 
        !newItem.finishId || 
        !newItem.quantity
    ) {
        return;
    }

    const dimValues = Object.values(newItem.dimensions);
    if (dimValues.length === 0 || dimValues.some(v => v === "" || v === null)) {
        return;
    }

    const fetchPrice = async () => {
        setLoadingPrice(true);
        try {
            const numericInputs = {};
            Object.keys(newItem.dimensions).forEach(key => {
                numericInputs[key] = parseFloat(newItem.dimensions[key]);
            });

            const payload = {
                productId: parseInt(newItem.productId),
                inputs: {
                    ...numericInputs,
                    quantity: parseInt(newItem.quantity),
                    door_style: { id: parseInt(newItem.doorStyleId) },
                    door_color: { id: parseInt(newItem.colorId) },
                    door_finish: { id: parseInt(newItem.finishId) }
                },
                userInputOptions: []
            };

            const response = await fetch(
                "/api/calculate-price",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                }
            );

            if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);

            const data = await response.json();

            if (data.success && data.data) {
                const lineSubtotal = parseFloat(data.data.subtotal);
                const unitPrice = lineSubtotal; // Assuming API returns unit price or calculate accordingly
                setNewItem(prev => ({ ...prev, price: unitPrice.toFixed(2) }));
            }
        } catch (err) {
            console.error("Pricing Error:", err);
        } finally {
            setLoadingPrice(false);
        }
    };

    const timeoutId = setTimeout(() => {
        fetchPrice();
    }, 500);

    return () => clearTimeout(timeoutId);

  }, [
    newItem.productId, 
    newItem.doorStyleId, 
    newItem.colorId, 
    newItem.finishId, 
    newItem.dimensions, 
    newItem.quantity
  ]);


  // --- API SAVE (Create / Update) ---
  const handleSaveItem = async () => {
    // 1. Validate
    let hasError = false;
    const currentErrors = {};

    if (activeDimensionsConfig) {
      Object.entries(activeDimensionsConfig).forEach(([key, config]) => {
        const val = parseFloat(newItem.dimensions[key]);
        if (!newItem.dimensions[key]) {
           currentErrors[key] = "Required";
           hasError = true;
        } else if ((config.min && val < config.min) || (config.max && val > config.max)) {
           currentErrors[key] = "Invalid range";
           hasError = true;
        }
      });
    } else {
       if(!newItem.dimensions.width) { currentErrors.width = "Required"; hasError = true; }
       if(!newItem.dimensions.height) { currentErrors.height = "Required"; hasError = true; }
    }

    if (hasError) {
      setErrors(currentErrors);
      return;
    }

    setSubmitting(true);

    // 2. Prepare Payload
    const unitPrice = parseFloat(newItem.price) || 0;
    const qty = parseInt(newItem.quantity) || 1;
    const total = unitPrice * qty;

    const payload = {
        productId: newItem.productId, // ID
        productName: selectedProduct?.title || "Unknown Product",
        doorStyleId: newItem.doorStyleId,
        doorStyleName: selectedDoorStyle?.name || "-",
        colorId: newItem.colorId,
        colorName: selectedDoorStyle?.colors.find(c => String(c.id) === newItem.colorId)?.name || "-",
        finishId: newItem.finishId,
        finishName: selectedDoorStyle?.finishes.find(f => String(f.id) === newItem.finishId)?.name || "-",
        dimensions: newItem.dimensions,
        quantity: qty,
        unitPrice: unitPrice,
        totalPrice: total
    };

    try {
        let response;
        if (editingId) {
            // UPDATE
            response = await fetch(`/api/quoteitems/${quoteId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: editingId, ...payload })
            });
        } else {
            // CREATE
            response = await fetch(`/api/quoteitems/${quoteId}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
        }

        if (response.ok) {
            // Refresh list from server to get sync'd IDs and data
            await fetchItems(); 
            toggleModal();
        } else {
            const errorData = await response.json();
            alert(`Error saving item: ${errorData.error || response.statusText}`);
        }

    } catch (error) {
        console.error("Save Error:", error);
        alert("Failed to save item.");
    } finally {
        setSubmitting(false);
    }
  };

  const handleEditItem = (id) => {
      const itemToEdit = items.find(i => i.id === id);
      if (itemToEdit) {
          setNewItem(itemToEdit.raw);
          setEditingId(id);
          setActiveModal(true);
      }
  };

  // --- API DELETE ---
  const handleDeleteItem = async (id) => {
    if(!confirm("Are you sure you want to delete this item?")) return;
    
    setSubmitting(true);
    try {
        const response = await fetch(`/api/quoteitems/${quoteId}`, {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ itemId: id })
        });

        if (response.ok) {
            await fetchItems(); // Refresh list
        } else {
            alert("Failed to delete item.");
        }
    } catch (err) {
        console.error("Delete Error", err);
    } finally {
        setSubmitting(false);
    }
  };

  // --- Totals ---
  const totals = useMemo(() => {
    const subtotal = items.reduce((acc, item) => acc + item.total, 0);
    const gst = subtotal * 0.10;
    return { subtotal, gst, total: subtotal + gst };
  }, [items]);

  // --- Table Rendering ---
  const resourceName = { singular: 'item', plural: 'items' };
  const { selectedResources, allResourcesSelected, handleSelectionChange } = useIndexResourceState(items);

  const rowMarkup = items.map(
    ({ id, productName, doorStyleName, doorStyleImage, colorName, dimensionsDisplay, quantity, unitPrice, total }, index) => (
      <IndexTable.Row id={id} key={id} position={index}>
        <IndexTable.Cell>
            <BlockStack gap="100">
                <Text variant="bodyMd" fontWeight="bold">{productName}</Text>
                <InlineStack gap="200" blockAlign="center">
                    <Thumbnail 
                        source={doorStyleImage || ImageIcon} 
                        alt={doorStyleName} 
                        size="small" 
                    />
                    <Text variant="bodySm" tone="subdued">{doorStyleName}</Text>
                </InlineStack>
            </BlockStack>
        </IndexTable.Cell>
        <IndexTable.Cell>{colorName}</IndexTable.Cell>
        <IndexTable.Cell>{dimensionsDisplay}</IndexTable.Cell>
        <IndexTable.Cell>{quantity}</IndexTable.Cell>
        <IndexTable.Cell>${unitPrice.toFixed(2)}</IndexTable.Cell>
        {/* <IndexTable.Cell>${total.toFixed(2)}</IndexTable.Cell> */}
       
       {
        ! readOnly &&  <IndexTable.Cell>
            <InlineStack gap="200" wrap={false}>
                <Button icon={EditIcon} onClick={() => handleEditItem(id)} variant="plain" disabled={submitting} />
                <Button icon={DeleteIcon} onClick={() => handleDeleteItem(id)} variant="plain" tone="critical" loading={submitting} />
            </InlineStack>
        </IndexTable.Cell>
       } 
      </IndexTable.Row>
    ),
  );

  return (
    <Card>
      <BlockStack gap="400">
        <InlineStack align="space-between">
          <Text as="h2" variant="headingMd">Quote Items</Text>
          {
            !readOnly &&   <Button variant="primary" icon={PlusIcon} onClick={() => { setEditingId(null); setActiveModal(true); }}>Add Item</Button>
          }
         
        </InlineStack>
        <Divider />

        {loadingItems ? (
             <Box padding="400">
                <BlockStack align="center" inlineAlign="center">
                    <Spinner size="large" />
                    <Text>Loading items...</Text>
                </BlockStack>
             </Box>
        ) : items.length === 0 ? (
          <EmptyState
            heading="Add items to this quote"
            image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
          >
             <p>Select products and configure dimensions.</p>
             <Button variant="primary" onClick={() => { setEditingId(null); setActiveModal(true); }} icon={PlusIcon}>Add Item</Button>
          </EmptyState>
        ) : (
          <IndexTable
            selectable={false}
            resourceName={resourceName}
            itemCount={items.length}
            selectedItemsCount={allResourcesSelected ? 'All' : selectedResources.length}
            onSelectionChange={handleSelectionChange}
            headings={[
              { title: 'Product / Style' }, 
              { title: 'Color' }, 
              { title: 'Dimensions' },
              { title: 'Qty' }, 
              // { title: 'Price' }, 
              { title: 'Total Price' }, 
              { title: 'Actions' },
            ]}
          >
            {rowMarkup}
          </IndexTable>
        )}

        {items.length > 0 && !loadingItems && (
            <Box paddingBlockStart="400">
            <InlineStack align="end">
                <div style={{ minWidth: '250px' }}>
                <BlockStack gap="200">
                    <InlineStack align="space-between"><Text>Subtotal:</Text><Text>${totals.subtotal.toFixed(2)}</Text></InlineStack>
                    <InlineStack align="space-between"><Text>GST (10%):</Text><Text>${totals.gst.toFixed(2)}</Text></InlineStack>
                    <Divider />
                    <InlineStack align="space-between">
                        <Text fontWeight="bold" variant="headingSm">Total:</Text>
                        <Text fontWeight="bold" variant="headingSm">${totals.total.toFixed(2)}</Text>
                    </InlineStack>
                </BlockStack>
                </div>
            </InlineStack>
            </Box>
        )}
      </BlockStack>

      <Modal
        open={activeModal}
        onClose={toggleModal}
        title={editingId ? "Edit Line Item" : "Add Line Item"}
        primaryAction={{
          content: editingId ? 'Update Item' : 'Add Item',
          onAction: handleSaveItem,
          loading: submitting, // Show loading on button
          disabled: !newItem.productId || !newItem.doorStyleId || loadingPrice || submitting
        }}
        secondaryActions={[{ content: 'Cancel', onAction: toggleModal, disabled: submitting }]}
      >
        <Modal.Section>
          <FormLayout>
            {/* ... (Fields remain mostly the same, ensuring values are passed correctly) ... */}
            <Select
              label="Product"
              options={[{label: 'Select...', value: ''}, ...productOptions]}
              value={newItem.productId}
              onChange={(v) => handleFieldChange(v, 'productId')}
            />

            <InlineStack gap="300" wrap={false}>
                <div style={{flex:1}}>
                   <Select
                       label="Door Style"
                       options={[{label: 'Select...', value: ''}, ...doorStyleOptions]}
                       value={newItem.doorStyleId}
                       onChange={(v) => handleFieldChange(v, 'doorStyleId')}
                       disabled={!newItem.productId}
                   />
                </div>
                <div style={{flex:1}}>
                   <Select
                       label="Color"
                       options={[{label: 'Select...', value: ''}, ...colorOptions]}
                       value={newItem.colorId}
                       onChange={(v) => handleFieldChange(v, 'colorId')}
                       disabled={!newItem.doorStyleId || colorOptions.length === 0}
                   />
                </div>
            </InlineStack>
            
            {selectedDoorStyle && (selectedDoorStyle.image || selectedDoorStyle.image?.src) && (
                <Box paddingBlockEnd="300">
                    <InlineStack align="start" gap="400" blockAlign="center">
                        <Thumbnail 
                            source={selectedDoorStyle.image.src || selectedDoorStyle.image} 
                            alt={selectedDoorStyle.name} 
                            size="medium" 
                        />
                        <Text tone="subdued">Selected: {selectedDoorStyle.name}</Text>
                    </InlineStack>
                </Box>
            )}

            <Select
                label="Finish"
                options={[{label: 'Select...', value: ''}, ...finishOptions]}
                value={newItem.finishId}
                onChange={(v) => handleFieldChange(v, 'finishId')}
                disabled={!newItem.doorStyleId || finishOptions.length === 0}
            />

            <Divider />

            <Text variant="headingSm">Dimensions</Text>
            {activeDimensionsConfig ? (
                <FormLayout.Group>
                    {Object.entries(activeDimensionsConfig).map(([key, config]) => (
                        <TextField
                            key={key}
                            label={`${formatLabel(key)} (mm)`}
                            type="number"
                            value={String(newItem.dimensions[key] || '')}
                            onChange={(val) => handleDimensionChange(val, key)}
                            autoComplete="off"
                            error={errors[key]}
                            helpText={`Range: ${config.min} - ${config.max} mm`}
                        />
                    ))}
                </FormLayout.Group>
            ) : (
                <FormLayout.Group>
                    <TextField
                        label="Width (mm)"
                        type="number"
                        value={String(newItem.dimensions.width || '')}
                        onChange={(val) => handleDimensionChange(val, 'width')}
                        autoComplete="off"
                        error={errors.width}
                    />
                    <TextField
                        label="Height (mm)"
                        type="number"
                        value={String(newItem.dimensions.height || '')}
                        onChange={(val) => handleDimensionChange(val, 'height')}
                        autoComplete="off"
                        error={errors.height}
                    />
                </FormLayout.Group>
            )}
            
            <Divider />

            <FormLayout.Group>
                <TextField 
                    label="Quantity" 
                    type="number" 
                    value={newItem.quantity} 
                    onChange={(v) => handleFieldChange(v, 'quantity')} 
                    autoComplete="off" 
                />
                <TextField 
                    label="Final Price" 
                    disabled
                    type="number" 
                    value={newItem.price} 
                    onChange={(v) => handleFieldChange(v, 'price')} 
                    prefix="$"
                    autoComplete="off"
                    suffix={loadingPrice ? <Spinner size="small" /> : null}
                />
            </FormLayout.Group>
          </FormLayout>
        </Modal.Section>
      </Modal>
    </Card>
  );
}