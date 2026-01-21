import { useState, useMemo, useCallback } from "react";
import {
  IndexTable,
  Text,
  Badge,
  Button,
  InlineStack,
  EmptySearchResult,
  IndexFilters,
  useSetIndexFiltersMode,
  ChoiceList,
  Box,
} from "@shopify/polaris";
import { EditIcon, DeleteIcon } from "@shopify/polaris-icons";

export function DoorColorsTable({
  colors = [],
  onEdit,
  onDelete,
  onCreate,
  isDeleting,
}) {
  const { mode, setMode } = useSetIndexFiltersMode();
  
  // --- State Management ---
  const [queryValue, setQueryValue] = useState("");
  const [sortValue, setSortValue] = useState(["name asc"]);
  const [selectedTab, setSelectedTab] = useState(0);
  const [statusFilter, setStatusFilter] = useState([]); 
  const [currentPage, setCurrentPage] = useState(1);
  
  const pageSize = 10;

  // --- Configuration ---
  const sortOptions = useMemo(() => [
    { label: "Name", value: "name asc", directionLabel: "A-Z" },
    { label: "Name", value: "name desc", directionLabel: "Z-A" },
    { label: "Brand", value: "brandName asc", directionLabel: "A-Z" },
    { label: "Brand", value: "brandName desc", directionLabel: "Z-A" },
    { label: "Surcharge", value: "surcharge asc", directionLabel: "Lowest first" },
    { label: "Surcharge", value: "surcharge desc", directionLabel: "Highest first" },
  ], []);

  const statusOptions = useMemo(() => [
    { label: "Active", value: "true" },
    { label: "Inactive", value: "false" },
  ], []);

  const tabs = [
    { id: "all", content: "All", onAction: () => {} },
    { id: "active", content: "Active", onAction: () => {} },
    { id: "inactive", content: "Inactive", onAction: () => {} },
  ];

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
    
    if (tabIndex === 1) setStatusFilter(["true"]);      
    else if (tabIndex === 2) setStatusFilter(["false"]); 
    else setStatusFilter([]);                           
  }, []);

  const handleClearAll = useCallback(() => {
    setQueryValue("");
    setStatusFilter([]);
    setSortValue(["name asc"]);
    setSelectedTab(0);
    setCurrentPage(1);
  }, []);

  // --- Filter Definitions ---
  const filters = [
    {
      key: "status",
      label: "Status",
      filter: (
        <ChoiceList
          title="Status"
          titleHidden
          allowMultiple
          choices={statusOptions}
          selected={statusFilter}
          onChange={(value) => {
            setStatusFilter(value);
            if (value.length === 1) {
                if (value[0] === "true") setSelectedTab(1);
                else if (value[0] === "false") setSelectedTab(2);
            } else {
                setSelectedTab(0);
            }
            setCurrentPage(1);
          }}
        />
      ),
      shortcut: true,
    },
  ];

  const appliedFilters = [];
  if (statusFilter.length > 0) {
    appliedFilters.push({
      key: "status",
      label: `Status: ${statusFilter.map(val => val === "true" ? "Active" : "Inactive").join(", ")}`,
      onRemove: () => {
        setStatusFilter([]);
        setSelectedTab(0);
        setCurrentPage(1);
      },
    });
  }

  // --- Data Processing (Filter -> Sort -> Paginate) ---
  const filteredColors = useMemo(() => {
    let result = [...colors];

    // 1. Search (Name, Hex, Brand, Supplier Code)
    if (queryValue.trim()) {
      const lowerQuery = queryValue.toLowerCase();
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(lowerQuery) ||
          (c.hexcode && c.hexcode.toLowerCase().includes(lowerQuery)) ||
          (c.brandName && c.brandName.toLowerCase().includes(lowerQuery)) ||
          (c.supplierCode && c.supplierCode.toLowerCase().includes(lowerQuery))
      );
    }

    // 2. Status Filter
    if (statusFilter.length > 0) {
      result = result.filter((c) => 
        statusFilter.includes(c.status ? "true" : "false")
      );
    }

    // 3. Sorting
    const [sortKey] = sortValue;
    result.sort((a, b) => {
      // Name Sort
      if (sortKey === "name asc") return a.name.localeCompare(b.name);
      if (sortKey === "name desc") return b.name.localeCompare(a.name);
      
      // Brand Sort
      if (sortKey === "brandName asc") return (a.brandName || "").localeCompare(b.brandName || "");
      if (sortKey === "brandName desc") return (b.brandName || "").localeCompare(a.brandName || "");

      // Surcharge Sort
      if (sortKey === "surcharge asc") return (a.surcharge || 0) - (b.surcharge || 0);
      if (sortKey === "surcharge desc") return (b.surcharge || 0) - (a.surcharge || 0);
      
      return 0;
    });

    return result;
  }, [colors, queryValue, statusFilter, sortValue]);

  // Pagination Logic
  const totalPages = Math.ceil(filteredColors.length / pageSize);
  const paginatedColors = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredColors.slice(start, start + pageSize);
  }, [filteredColors, currentPage]);


  // --- Empty State Markup ---
  const emptyStateMarkup = (
    <EmptySearchResult
      title={"No colors found"}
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
        overflowY="hidden"
        background="bg-surface"
    >
      <IndexFilters
        sortOptions={sortOptions}
        sortSelected={sortValue}
        onSort={handleSortChange}
        queryValue={queryValue}
        queryPlaceholder="Search name, brand, or code..."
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
        resourceName={{ singular: "color", plural: "colors" }}
        itemCount={filteredColors.length}
        selectedItemsCount={0}
        selectable={false}
        emptyState={emptyStateMarkup} 
        pagination={{
          hasPrevious: currentPage > 1,
          onPrevious: () => setCurrentPage((prev) => Math.max(prev - 1, 1)),
          hasNext: currentPage < totalPages,
          onNext: () => setCurrentPage((prev) => Math.min(prev + 1, totalPages)),
        }}
        headings={[
          { title: "Preview" },
          { title: "Name" },
          { title: "Brand" },          // New Column
          { title: "Supplier Code" },  // New Column
          { title: "Hex Code" },
          { title: "Surcharge" },
          { title: "Linked Styles" },
          { title: "Status" },
          { title: "Actions" },
        ]}
      >
        {paginatedColors.map((item, index) => (
          <IndexTable.Row id={item.id} key={item.id} position={index}>
            
            {/* 1. Preview */}
            <IndexTable.Cell>
              <InlineStack gap="200" align="start" blockAlign="center">
                <div
                  style={{
                    width: "24px",
                    height: "24px",
                    borderRadius: "4px",
                    backgroundColor: item.hexcode || "#ccc",
                    border: "1px solid #e1e3e5",
                  }}
                />
              </InlineStack>
            </IndexTable.Cell>

            {/* 2. Name */}
            <IndexTable.Cell>
              <Text fontWeight="bold" as="span">{item.name}</Text>
            </IndexTable.Cell>

            {/* 3. Brand Name */}
            <IndexTable.Cell>
              {item.brandName || <Text tone="subdued" as="span">-</Text>}
            </IndexTable.Cell>

            {/* 4. Supplier Code */}
            <IndexTable.Cell>
              {item.supplierCode || <Text tone="subdued" as="span">-</Text>}
            </IndexTable.Cell>

            {/* 5. Hex Code */}
            <IndexTable.Cell>{item.hexcode || "N/A"}</IndexTable.Cell>

            {/* 6. Surcharge */}
            <IndexTable.Cell>
              {item.surcharge ? `+$${item.surcharge.toFixed(2)}` : "-"}
            </IndexTable.Cell>

            {/* 7. Linked Styles */}
            <IndexTable.Cell>
              <Badge tone="info">
                {item.doorStyles ? item.doorStyles.length : 0} Styles
              </Badge>
            </IndexTable.Cell>

            {/* 8. Status */}
            <IndexTable.Cell>
              <Badge tone={item.status ? "success" : "critical"}>
                {item.status ? "Active" : "Inactive"}
              </Badge>
            </IndexTable.Cell>

            {/* 9. Actions */}
            <IndexTable.Cell>
              <InlineStack gap="200">
                <Button
                  icon={EditIcon}
                  size="slim"
                  onClick={() => onEdit(item)}
                  accessibilityLabel={`Edit ${item.name}`}
                />
                <Button
                  icon={DeleteIcon}
                  tone="critical"
                  size="slim"
                  loading={isDeleting} 
                  onClick={() => onDelete(item)}
                  accessibilityLabel={`Delete ${item.name}`}
                />
              </InlineStack>
            </IndexTable.Cell>
          </IndexTable.Row>
        ))}
      </IndexTable>
    </Box>
  );
}