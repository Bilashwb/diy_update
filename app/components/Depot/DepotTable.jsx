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
  BlockStack
} from "@shopify/polaris";
import { EditIcon, DeleteIcon } from "@shopify/polaris-icons";

export function DepotTable({ depots = [], onEdit, onDelete, isDeleting }) {
  const { mode, setMode } = useSetIndexFiltersMode();

  // --- State Management ---
  const [queryValue, setQueryValue] = useState("");
  const [sortValue, setSortValue] = useState(["name asc"]);
  const [selectedTab, setSelectedTab] = useState(0);
  const [statusFilter, setStatusFilter] = useState([]); // Stores "Active" or "Inactive" strings
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // --- Configuration ---
  const sortOptions = useMemo(
    () => [
      { label: "Name", value: "name asc", directionLabel: "A-Z" },
      { label: "Name", value: "name desc", directionLabel: "Z-A" },
      { label: "State", value: "state asc", directionLabel: "A-Z" },
      { label: "Created", value: "createdAt desc", directionLabel: "Newest" },
    ],
    []
  );

  const statusOptions = useMemo(
    () => [
      { label: "Active", value: "Active" },
      { label: "Inactive", value: "Inactive" },
    ],
    []
  );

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
    
    // Automatically set the status filter based on the tab
    if (tabIndex === 1) {
      setStatusFilter(["Active"]);
    } else if (tabIndex === 2) {
      setStatusFilter(["Inactive"]);
    } else {
      setStatusFilter([]);
    }
  }, []);

  const handleClearAll = useCallback(() => {
    setQueryValue("");
    setStatusFilter([]);
    setSortValue(["name asc"]);
    setSelectedTab(0);
    setCurrentPage(1);
  }, []);

  // --- Filter Logic (UI Definition) ---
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
          onChange={(value) => setStatusFilter(value)}
        />
      ),
      shortcut: true,
    },
  ];

  const appliedFilters =
    statusFilter.length > 0
      ? [
          {
            key: "status",
            label: `Status: ${statusFilter.join(", ")}`,
            onRemove: () => setStatusFilter([]),
          },
        ]
      : [];

  // --- Data Processing (Search, Sort, Filter) ---
  const filteredDepots = useMemo(() => {
    let result = [...depots];

    // 1. Search
    if (queryValue.trim()) {
      const lowerQuery = queryValue.toLowerCase();
      result = result.filter(
        (item) =>
          (item.name && item.name.toLowerCase().includes(lowerQuery)) ||
          (item.companyName && item.companyName.toLowerCase().includes(lowerQuery)) ||
          (item.suburb && item.suburb.toLowerCase().includes(lowerQuery)) ||
          (item.address && item.address.toLowerCase().includes(lowerQuery))
      );
    }

    // 2. Status Filter
    // DB has `isActive` (boolean), Filter has ["Active", "Inactive"] (strings)
    if (statusFilter.length > 0) {
      result = result.filter((item) => {
        const itemStatus = item.isActive ? "Active" : "Inactive";
        return statusFilter.includes(itemStatus);
      });
    }

    // 3. Sorting
    const [sortKey] = sortValue;
    result.sort((a, b) => {
      if (sortKey === "name asc") return a.name.localeCompare(b.name);
      if (sortKey === "name desc") return b.name.localeCompare(a.name);
      if (sortKey === "state asc") return a.state.localeCompare(b.state);
      if (sortKey === "createdAt desc")
        return new Date(b.createdAt) - new Date(a.createdAt);
      return 0;
    });

    return result;
  }, [depots, queryValue, statusFilter, sortValue]);

  // --- Pagination ---
  const totalPages = Math.ceil(filteredDepots.length / pageSize);
  const paginatedDepots = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredDepots.slice(start, start + pageSize);
  }, [filteredDepots, currentPage]);

  // --- Empty State ---
  const emptyStateMarkup = (
    <EmptySearchResult
      title={"No locations found"}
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
        queryPlaceholder="Search name, suburb, address..."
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
        resourceName={{ singular: "depot", plural: "depots" }}
        itemCount={filteredDepots.length}
        selectedItemsCount={0}
        selectable={false} // Set to true if you want bulk actions later
        emptyState={emptyStateMarkup}
        pagination={{
          hasPrevious: currentPage > 1,
          onPrevious: () => setCurrentPage((prev) => Math.max(prev - 1, 1)),
          hasNext: currentPage < totalPages,
          onNext: () =>
            setCurrentPage((prev) => Math.min(prev + 1, totalPages)),
        }}
        headings={[
          { title: "Name" },
          { title: "Address" },
          { title: "Region" },
          { title: "Hours" },
          { title: "Status" },
          { title: "Actions" },
        ]}
      >
        {paginatedDepots.map((item, index) => {
            // Calculate active hours summary for display
            const activeDays = Array.isArray(item.timing) 
                ? item.timing.filter(t => t.isOpen).length 
                : 0;

            return (
              <IndexTable.Row id={item.id} key={item.id} position={index}>
                {/* Name & Company */}
                <IndexTable.Cell>
                  <BlockStack>
                    <Text fontWeight="bold" as="span">{item.name}</Text>
                    {item.companyName && (
                        <Text variant="bodySm" tone="subdued" as="span">
                        {item.companyName}
                        </Text>
                    )}
                  </BlockStack>
                </IndexTable.Cell>

                {/* Address */}
                <IndexTable.Cell>
                  <Text>{item.address}</Text>
                </IndexTable.Cell>

                {/* Region */}
                <IndexTable.Cell>
                  <Text>{item.suburb}, {item.state} {item.postcode}</Text>
                </IndexTable.Cell>

                {/* Hours Summary */}
                <IndexTable.Cell>
                  <Text tone="subdued">
                    {activeDays > 0 ? `${activeDays} days/week` : 'Closed'}
                  </Text>
                </IndexTable.Cell>

                {/* Status */}
                <IndexTable.Cell>
                  <Badge
                    tone={item.isActive ? "success" : "critical"}
                  >
                    {item.isActive ? "Active" : "Inactive"}
                  </Badge>
                </IndexTable.Cell>

                {/* Actions */}
                <IndexTable.Cell>
                   <InlineStack gap="200">
                    <Button 
                        icon={EditIcon} 
                        onClick={() => onEdit(item)} 
                        variant="plain" 
                        accessibilityLabel={`Edit ${item.name}`}
                    />
                    <Button
                        icon={DeleteIcon}
                        tone="critical"
                        variant="plain"
                        onClick={() => onDelete(item)}
                        disabled={isDeleting}
                        accessibilityLabel={`Delete ${item.name}`}
                    />
                  </InlineStack>
                </IndexTable.Cell>
              </IndexTable.Row>
            );
        })}
      </IndexTable>
    </Box>
  );
}