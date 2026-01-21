import { useState, useMemo, useCallback } from "react";
import {
  IndexTable,
  Text,
  Badge,
  Button,
  IndexFilters,
  useSetIndexFiltersMode,
  ChoiceList,
  Box,
  EmptySearchResult,
  InlineStack,
  BlockStack,
} from "@shopify/polaris";
import { ViewIcon } from "@shopify/polaris-icons";

export function OrderTable({ orders = [], onView }) {
  const { mode, setMode } = useSetIndexFiltersMode();

  // --- State Management ---
  const [queryValue, setQueryValue] = useState("");
  const [sortValue, setSortValue] = useState(["createdAt desc"]);
  const [selectedTab, setSelectedTab] = useState(0);
  
  // Filters
  const [paymentStatusFilter, setPaymentStatusFilter] = useState([]);
  const [productionStatusFilter, setProductionStatusFilter] = useState([]);
  
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // --- Configuration ---
  const sortOptions = useMemo(
    () => [
      { label: "Order #", value: "orderNumber desc", directionLabel: "Desc" },
      { label: "Order #", value: "orderNumber asc", directionLabel: "Asc" },
      { label: "Date", value: "createdAt desc", directionLabel: "Newest" },
      { label: "Date", value: "createdAt asc", directionLabel: "Oldest" },
      { label: "Total", value: "total desc", directionLabel: "Highest" },
      { label: "Total", value: "total asc", directionLabel: "Lowest" },
      { label: "Customer", value: "customerName asc", directionLabel: "A-Z" },
    ],
    []
  );

  // Tabs Configuration
  const tabs = [
    { id: "all", content: "All", onAction: () => {} },
    { id: "unpaid", content: "Unpaid", onAction: () => {} },
    { id: "pending_production", content: "In Production", onAction: () => {} },
    { id: "completed", content: "Completed", onAction: () => {} },
  ];

  // --- Helpers for Status Colors ---
  const getPaymentBadgeTone = (status) => {
    switch (status) {
      case "PAID": return "success";
      case "PARTIALLY_PAID": return "warning";
      case "REFUNDED": return "info";
      case "UNPAID": return "critical";
      default: return "new";
    }
  };

  const getProductionBadgeTone = (status) => {
    switch (status) {
      case "COMPLETED": return "success";
      case "IN_PROGRESS": return "info";
      case "NOT_STARTED": return "subdued";
      default: return "new";
    }
  };

  const getOrderBadgeTone = (status) => {
    switch (status) {
      case "COMPLETED": return "success";
      case "CANCELLED": return "critical";
      case "PENDING": return "attention";
      default: return "base";
    }
  };

  // --- Handlers ---
  const handleQueryChange = useCallback((value) => {
    setQueryValue(value);
    setCurrentPage(1);
  }, []);

  const handleSortChange = useCallback((value) => {
    setSortValue(value);
    setCurrentPage(1);
  }, []);

  const handleTabChange = useCallback((tabIndex) => {
    setSelectedTab(tabIndex);
    setCurrentPage(1);
    
    // Reset specific filters when changing tabs to avoid confusion
    setPaymentStatusFilter([]);
    setProductionStatusFilter([]);
  }, []);

  const handleClearAll = useCallback(() => {
    setQueryValue("");
    setPaymentStatusFilter([]);
    setProductionStatusFilter([]);
    setSortValue(["createdAt desc"]);
    setSelectedTab(0);
    setCurrentPage(1);
  }, []);

  // --- Filter Logic (UI) ---
  const filters = [
    {
      key: "paymentStatus",
      label: "Payment Status",
      filter: (
        <ChoiceList
          title="Payment Status"
          titleHidden
          allowMultiple
          choices={[
            { label: "Paid", value: "PAID" },
            { label: "Unpaid", value: "UNPAID" },
            { label: "Refunded", value: "REFUNDED" },
          ]}
          selected={paymentStatusFilter}
          onChange={setPaymentStatusFilter}
        />
      ),
      shortcut: true,
    },
    {
        key: "productionStatus",
        label: "Production Status",
        filter: (
          <ChoiceList
            title="Production Status"
            titleHidden
            allowMultiple
            choices={[
              { label: "Not Started", value: "NOT_STARTED" },
              { label: "In Progress", value: "IN_PROGRESS" },
              { label: "Completed", value: "COMPLETED" },
            ]}
            selected={productionStatusFilter}
            onChange={setProductionStatusFilter}
          />
        ),
      },
  ];

  const appliedFilters = [];
  if (paymentStatusFilter.length > 0) {
    appliedFilters.push({
      key: "paymentStatus",
      label: `Payment: ${paymentStatusFilter.join(", ")}`,
      onRemove: () => setPaymentStatusFilter([]),
    });
  }
  if (productionStatusFilter.length > 0) {
    appliedFilters.push({
      key: "productionStatus",
      label: `Production: ${productionStatusFilter.join(", ")}`,
      onRemove: () => setProductionStatusFilter([]),
    });
  }

  // --- Data Processing ---
  const filteredOrders = useMemo(() => {
    let result = [...orders];

    // 1. Tab Logic
    if (selectedTab === 1) { // Unpaid
        result = result.filter(o => o.paymentStatus === "UNPAID");
    } else if (selectedTab === 2) { // In Production
        result = result.filter(o => o.productionstatus === "IN_PROGRESS" || o.productionstatus === "NOT_STARTED");
    } else if (selectedTab === 3) { // Completed
        result = result.filter(o => o.status === "COMPLETED");
    }

    // 2. Search
    if (queryValue.trim()) {
      const lowerQuery = queryValue.toLowerCase();
      result = result.filter(
        (item) =>
          (item.orderNumber && item.orderNumber.toLowerCase().includes(lowerQuery)) ||
          (item.customerName && item.customerName.toLowerCase().includes(lowerQuery)) ||
          (item.customerEmail && item.customerEmail.toLowerCase().includes(lowerQuery)) ||
          (item.company && item.company.toLowerCase().includes(lowerQuery))
      );
    }

    // 3. Filters
    if (paymentStatusFilter.length > 0) {
      result = result.filter(o => paymentStatusFilter.includes(o.paymentStatus));
    }
    if (productionStatusFilter.length > 0) {
      result = result.filter(o => productionStatusFilter.includes(o.productionstatus));
    }

    // 4. Sorting
    const [sortKey] = sortValue;
    result.sort((a, b) => {
      if (sortKey === "orderNumber asc") return a.orderNumber.localeCompare(b.orderNumber);
      if (sortKey === "orderNumber desc") return b.orderNumber.localeCompare(a.orderNumber);
      
      if (sortKey === "customerName asc") return a.customerName.localeCompare(b.customerName);
      
      if (sortKey === "total asc") return a.total - b.total;
      if (sortKey === "total desc") return b.total - a.total;

      if (sortKey === "createdAt desc")
        return new Date(b.createdAt) - new Date(a.createdAt);
      if (sortKey === "createdAt asc")
        return new Date(a.createdAt) - new Date(b.createdAt);
      
      return 0;
    });

    return result;
  }, [orders, queryValue, sortValue, selectedTab, paymentStatusFilter, productionStatusFilter]);

  // --- Pagination ---
  const totalPages = Math.ceil(filteredOrders.length / pageSize);
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredOrders.slice(start, start + pageSize);
  }, [filteredOrders, currentPage]);

  const emptyStateMarkup = (
    <EmptySearchResult
      title={"No orders found"}
      description={"Try changing the filters or search term"}
      withIllustration
    />
  );

  return (
    <Box
      borderRadius="200"
      borderColor="border"
      borderWidth="025"
      borderStyle="solid"
      overflowX="hidden"
      background="bg-surface"
    >
      <IndexFilters
        sortOptions={sortOptions}
        sortSelected={sortValue}
        onSort={handleSortChange}
        queryValue={queryValue}
        queryPlaceholder="Search order #, customer..."
        onQueryChange={handleQueryChange}
        onQueryClear={() => handleQueryChange("")}
        cancelAction={{
          onAction: () => handleQueryChange(""),
          disabled: false,
          loading: false,
        }}
        tabs={tabs}
        selected={selectedTab}
        onSelect={handleTabChange}
        canCreateNewView={false}
        filters={filters}
        appliedFilters={appliedFilters}
        onClearAll={handleClearAll}
        mode={mode}
        setMode={setMode}
      />

      <IndexTable
        resourceName={{ singular: "order", plural: "orders" }}
        itemCount={filteredOrders.length}
        selectedItemsCount={0}
        selectable={false}
        emptyState={emptyStateMarkup}
        pagination={{
          hasPrevious: currentPage > 1,
          onPrevious: () => setCurrentPage((prev) => Math.max(prev - 1, 1)),
          hasNext: currentPage < totalPages,
          onNext: () =>
            setCurrentPage((prev) => Math.min(prev + 1, totalPages)),
        }}
        headings={[
          { title: "Order" },
          { title: "Date" },
          { title: "Customer" },
          { title: "Payment" },
          { title: "Production" },
          { title: "Total" },
          { title: "Status" },
          { title: "Action" },
        ]}
      >
        {paginatedOrders.map((item, index) => (
          <IndexTable.Row id={item.id} key={item.id} position={index}>
            
            {/* Order # */}
            <IndexTable.Cell>
              <Text fontWeight="bold" as="span">{item.orderNumber}</Text>
            </IndexTable.Cell>

            {/* Date */}
            <IndexTable.Cell>
              <Text as="span">{new Date(item.createdAt).toLocaleDateString()}</Text>
            </IndexTable.Cell>

            {/* Customer */}
            <IndexTable.Cell>
              <BlockStack>
                <Text fontWeight="bold">{item.customerName}</Text>
                {item.company && <Text variant="bodySm" tone="subdued">{item.company}</Text>}
              </BlockStack>
            </IndexTable.Cell>

             {/* Payment */}
            <IndexTable.Cell>
               <Badge tone={getPaymentBadgeTone(item.paymentStatus)}>
                 {item.paymentStatus.replace('_', ' ')}
               </Badge>
            </IndexTable.Cell>

            {/* Production */}
            <IndexTable.Cell>
               <Badge tone={getProductionBadgeTone(item.productionstatus)}>
                 {item.productionstatus.replace('_', ' ')}
               </Badge>
            </IndexTable.Cell>

            {/* Total */}
            <IndexTable.Cell>
              <Text>${item.total.toFixed(2)}</Text>
            </IndexTable.Cell>

            {/* Status */}
            <IndexTable.Cell>
              <Badge tone={getOrderBadgeTone(item.status)}>
                 {item.status}
              </Badge>
            </IndexTable.Cell>

            {/* Actions */}
            <IndexTable.Cell>
               <Button 
                   icon={ViewIcon} 
                   onClick={() => onView(item.id)} 
                   variant="plain"
                   accessibilityLabel={`View Order ${item.orderNumber}`}
               />
            </IndexTable.Cell>
          </IndexTable.Row>
        ))}
      </IndexTable>
    </Box>
  );
}