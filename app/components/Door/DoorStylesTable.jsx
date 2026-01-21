import { useState, useMemo, useCallback } from "react";
import {
  IndexTable,
  Text,
  Badge,
  Button,
  InlineStack,
  Thumbnail,
  EmptySearchResult,
  IndexFilters,
  useSetIndexFiltersMode,
  ChoiceList,
  Box,
} from "@shopify/polaris";
import { EditIcon, DeleteIcon, ImageIcon } from "@shopify/polaris-icons";

export function DoorStylesTable({
  styles = [], // Default to empty array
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
  const [statusFilter, setStatusFilter] = useState([]); // 'true' or 'false'
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // --- Configuration ---
  const sortOptions = useMemo(() => [
    { label: "Name", value: "name asc", directionLabel: "A-Z" },
    { label: "Name", value: "name desc", directionLabel: "Z-A" },
    { label: "Price", value: "price asc", directionLabel: "Lowest first" },
    { label: "Price", value: "price desc", directionLabel: "Highest first" },
    { label: "Thickness", value: "thickness asc", directionLabel: "Thinnest first" },
    { label: "Thickness", value: "thickness desc", directionLabel: "Thickest first" },
    { label: "Weight", value: "weight asc", directionLabel: "Lightest first" },
    { label: "Weight", value: "weight desc", directionLabel: "Heaviest first" },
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
    
    // Auto-filter based on tab
    if (tabIndex === 1) setStatusFilter(["true"]);       // Active
    else if (tabIndex === 2) setStatusFilter(["false"]); // Inactive
    else setStatusFilter([]);                            // All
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
            // Sync Tabs logic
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
  const filteredStyles = useMemo(() => {
    let result = [...styles];

    // 1. Search (Name)
    if (queryValue.trim()) {
      const lowerQuery = queryValue.toLowerCase();
      result = result.filter(
        (s) => s.name && s.name.toLowerCase().includes(lowerQuery)
      );
    }

    // 2. Status Filter
    if (statusFilter.length > 0) {
      result = result.filter((s) => 
        statusFilter.includes(s.status ? "true" : "false")
      );
    }

    // 3. Sorting
    const [sortKey] = sortValue;
    result.sort((a, b) => {
      if (sortKey === "name asc") return a.name.localeCompare(b.name);
      if (sortKey === "name desc") return b.name.localeCompare(a.name);
      if (sortKey === "price asc") return (a.price || 0) - (b.price || 0);
      if (sortKey === "price desc") return (b.price || 0) - (a.price || 0);
      if (sortKey === "thickness asc") return (a.thickness || 0) - (b.thickness || 0);
      if (sortKey === "thickness desc") return (b.thickness || 0) - (a.thickness || 0);
      if (sortKey === "weight asc") return (a.weight || 0) - (b.weight || 0);
      if (sortKey === "weight desc") return (b.weight || 0) - (a.weight || 0);
      return 0;
    });

    return result;
  }, [styles, queryValue, statusFilter, sortValue]);

  // Pagination Logic
  const totalPages = Math.ceil(filteredStyles.length / pageSize);
  const paginatedStyles = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredStyles.slice(start, start + pageSize);
  }, [filteredStyles, currentPage]);

  // --- Empty State (Filtered) ---
  const emptyStateMarkup = (
    <EmptySearchResult
      title={"No styles found"}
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
        queryPlaceholder="Search style name..."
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
        resourceName={{ singular: "style", plural: "styles" }}
        itemCount={filteredStyles.length}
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
          { title: "Image" },
          { title: "Name" },
          { title: "Price" },
          { title: "Thickness" },
          { title: "Weight" },
          { title: "Status" },
          { title: "Actions" },
        ]}
      >
        {paginatedStyles.map((item, index) => (
          <IndexTable.Row id={item.id} key={item.id} position={index}>
            <IndexTable.Cell>
              <Thumbnail 
                source={item.image || ImageIcon} 
                size="small" 
                alt={item.name} 
              />
            </IndexTable.Cell>

            <IndexTable.Cell>
              <Text fontWeight="bold">{item.name}</Text>
            </IndexTable.Cell>

            <IndexTable.Cell>
              ${item.price ? item.price.toFixed(2) : "0.00"}
            </IndexTable.Cell>
            
            <IndexTable.Cell>{item.thickness}mm</IndexTable.Cell>
            <IndexTable.Cell>{item.weight}kg</IndexTable.Cell>

            <IndexTable.Cell>
              <Badge tone={item.status ? "success" : "critical"}>
                {item.status ? "Active" : "Inactive"}
              </Badge>
            </IndexTable.Cell>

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