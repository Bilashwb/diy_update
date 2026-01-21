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
  Tooltip,
} from "@shopify/polaris";
import { EditIcon, DeleteIcon } from "@shopify/polaris-icons";

export function DoorFinishesTable({
  finishes = [], // Default to empty array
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
    if (tabIndex === 1) setStatusFilter(["true"]);      // Active
    else if (tabIndex === 2) setStatusFilter(["false"]); // Inactive
    else setStatusFilter([]);                           // All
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
  const filteredFinishes = useMemo(() => {
    let result = [...finishes];

    // 1. Search (Name, Finish Type, or ANY Connected Style Name)
    if (queryValue.trim()) {
      const lowerQuery = queryValue.toLowerCase();
      result = result.filter(
        (f) =>
          (f.name && f.name.toLowerCase().includes(lowerQuery)) ||
          (f.finish && f.finish.toLowerCase().includes(lowerQuery)) ||
          // UPDATED: Check if ANY connected style matches the search
          (f.styles && f.styles.some(s => s.name.toLowerCase().includes(lowerQuery)))
      );
    }

    // 2. Status Filter
    if (statusFilter.length > 0) {
      result = result.filter((f) => 
        statusFilter.includes(f.status ? "true" : "false")
      );
    }

    // 3. Sorting
    const [sortKey] = sortValue;
    result.sort((a, b) => {
      if (sortKey === "name asc") return a.name.localeCompare(b.name);
      if (sortKey === "name desc") return b.name.localeCompare(a.name);
      if (sortKey === "price asc") return (a.price || 0) - (b.price || 0);
      if (sortKey === "price desc") return (b.price || 0) - (a.price || 0);
      return 0;
    });

    return result;
  }, [finishes, queryValue, statusFilter, sortValue]);

  // Pagination Logic
  const totalPages = Math.ceil(filteredFinishes.length / pageSize);
  const paginatedFinishes = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredFinishes.slice(start, start + pageSize);
  }, [filteredFinishes, currentPage]);

  // --- Empty State (Filtered) ---
  const emptyStateMarkup = (
    <EmptySearchResult
      title={"No finishes found"}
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
        queryPlaceholder="Search name, type, or style..."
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
        resourceName={{ singular: "finish", plural: "finishes" }}
        itemCount={filteredFinishes.length}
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
          { title: "Name" },
          { title: "Finish Type" },
          { title: "Price" },
          { title: "Associated Styles" }, // Updated Title
          { title: "Status" },
          { title: "Actions" },
        ]}
      >
        {paginatedFinishes.map((item, index) => (
          <IndexTable.Row id={item.id} key={item.id} position={index}>
            <IndexTable.Cell>
              <Text fontWeight="bold">{item.name}</Text>
            </IndexTable.Cell>

            <IndexTable.Cell>{item.finish || "-"}</IndexTable.Cell>

            <IndexTable.Cell>
              {item.price ? `$${item.price.toFixed(2)}` : "Free"}
            </IndexTable.Cell>

            <IndexTable.Cell>
              {/* UPDATED: Loop through styles array to render badges */}
              {item.styles && item.styles.length > 0 ? (
                <InlineStack gap="100" wrap>
                  {item.styles.slice(0, 3).map((style) => (
                    <Badge key={style.id} tone="info">{style.name}</Badge>
                  ))}
                  {/* Show a '+X more' badge if there are more than 3 styles */}
                  {item.styles.length > 3 && (
                    <Tooltip content={item.styles.slice(3).map(s => s.name).join(", ")}>
                         <Badge tone="subdued">+{item.styles.length - 3} more</Badge>
                    </Tooltip>
                  )}
                </InlineStack>
              ) : (
                <Text tone="subdued">Global / None</Text>
              )}
            </IndexTable.Cell>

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