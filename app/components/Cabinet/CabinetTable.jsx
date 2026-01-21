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
} from "@shopify/polaris";
import { ViewIcon } from "@shopify/polaris-icons";

export default function CabinetTable({ cabinets = [] }) {
  console.log(cabinets);
  const { mode, setMode } = useSetIndexFiltersMode();

  // --- State Management ---
  const [queryValue, setQueryValue] = useState("");
  const [sortValue, setSortValue] = useState(["title asc"]);
  const [selectedTab, setSelectedTab] = useState(0);
  const [statusFilter, setStatusFilter] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // --- Configuration ---
  const sortOptions = useMemo(
    () => [
      { label: "Title", value: "title asc", directionLabel: "A-Z" },
      { label: "Title", value: "title desc", directionLabel: "Z-A" },
      { label: "Price", value: "price asc", directionLabel: "Low-High" },
      { label: "Price", value: "price desc", directionLabel: "High-Low" },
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
    setStatusFilter(tabIndex === 1 ? ["Active"] : []);
  }, []);

  const handleClearAll = useCallback(() => {
    setQueryValue("");
    setStatusFilter([]);
    setSortValue(["title asc"]);
    setSelectedTab(0);
    setCurrentPage(1);
  }, []);

  // --- Filter Logic ---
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

  // --- Data Processing ---
  const filteredCabinets = useMemo(() => {
    let result = [...cabinets];

    if (queryValue.trim()) {
      const lowerQuery = queryValue.toLowerCase();
      result = result.filter(
        (c) =>
          (c.title && c.title.toLowerCase().includes(lowerQuery)) ||
          (c.cabinetType && c.cabinetType.toLowerCase().includes(lowerQuery))
      );
    }

    if (statusFilter.length > 0) {
      result = result.filter((c) => statusFilter.includes(c.status));
    }

    const [sortKey] = sortValue;
    result.sort((a, b) => {
      if (sortKey === "title asc") return a.title.localeCompare(b.title);
      if (sortKey === "title desc") return b.title.localeCompare(a.title);
      if (sortKey === "price asc") return (a.price || 0) - (b.price || 0);
      if (sortKey === "price desc") return (b.price || 0) - (a.price || 0);
      if (sortKey === "createdAt desc")
        return new Date(b.createdAt) - new Date(a.createdAt);
      return 0;
    });

    return result;
  }, [cabinets, queryValue, statusFilter, sortValue]);

  // Pagination
  const totalPages = Math.ceil(filteredCabinets.length / pageSize);
  const paginatedCabinets = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCabinets.slice(start, start + pageSize);
  }, [filteredCabinets, currentPage]);

  const emptyStateMarkup = (
    <EmptySearchResult
      title={"No products found"}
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
        queryPlaceholder="Search title..."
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
        resourceName={{ singular: "product", plural: "products" }}
        itemCount={filteredCabinets.length}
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
          { title: "Title" },
          { title: "Price" },
          { title: "Room" },
          { title: "Category" },
          { title: "Sub Category" },
          { title: "Cabinet Type" },
          { title: "Assembly" },
          { title: "Status" },
          { title: "Created At" },
          { title: "" }, // Action column
        ]}
      >
        {paginatedCabinets.map((item, index) => (
          <IndexTable.Row id={item.id} key={item.id} position={index}>
            {/* Title */}
            <IndexTable.Cell>
            <InlineStack gap={"200"}>  <Text fontWeight="bold">{item.title}</Text>
                {item.is_featured &&    <Badge tone="info" size="small">
                  Featured
                </Badge>}</InlineStack>
            </IndexTable.Cell>

            {/* Price */}
            <IndexTable.Cell>
              <Text>${(item.price ?? 0).toFixed(2)}</Text>
            </IndexTable.Cell>

            {/* Room (Nested Object) */}
            <IndexTable.Cell>
              <Text variant="bodySm">{item.room?.title || "-"}</Text>
            </IndexTable.Cell>

            {/* Category (Nested Object) */}
            <IndexTable.Cell>
              <Text variant="bodySm">{item.category?.title || "-"}</Text>
            </IndexTable.Cell>

            {/* Sub Category (Nested Object) */}
            <IndexTable.Cell>
              <Text variant="bodySm">{item.sub_category?.title || "-"}</Text>
            </IndexTable.Cell>

       

            {/* Cabinet Type */}
            <IndexTable.Cell>{item.cabinetType}</IndexTable.Cell>

            {/* Assembly */}
            <IndexTable.Cell>{item.assembly ? "Yes" : "No"}</IndexTable.Cell>

            {/* Status */}
            <IndexTable.Cell>
              <Badge
                tone={
                  item.status.toLowerCase() === "active"
                    ? "success"
                    : "attention"
                }
              >
                {item.status}
              </Badge>
            </IndexTable.Cell>

            {/* Created At */}
            <IndexTable.Cell>
              <Text variant="bodySm" tone="subdued">
                {new Date(item.createdAt).toLocaleDateString()}
              </Text>
            </IndexTable.Cell>

            {/* Action */}
            <IndexTable.Cell>
              <Button
                icon={ViewIcon}
                size="slim"
                variant="plain"
                url={`/app/cabinet/${item.id}`}
                accessibilityLabel={`View ${item.title}`}
              />
            </IndexTable.Cell>
          </IndexTable.Row>
        ))}
      </IndexTable>
    </Box>
  );
}