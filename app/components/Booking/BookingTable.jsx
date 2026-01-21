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
  Link,
  Icon
} from "@shopify/polaris";
import { EditIcon, DeleteIcon, NoteIcon, ViewIcon } from "@shopify/polaris-icons";

export function BookingTable({ bookings = [], onEdit, onDelete, isDeleting }) {
  const { mode, setMode } = useSetIndexFiltersMode();

  // --- State Management ---
  const [queryValue, setQueryValue] = useState("");
  const [sortValue, setSortValue] = useState(["createdAt desc"]);
  const [selectedTab, setSelectedTab] = useState(0);
  const [statusFilter, setStatusFilter] = useState([]); // Values: "Booked", "Pending"
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // --- Configuration ---
  const sortOptions = useMemo(
    () => [
      { label: "Job Name", value: "jobName asc", directionLabel: "A-Z" },
      { label: "Company", value: "company asc", directionLabel: "A-Z" },
      { label: "Available Date", value: "availableDate asc", directionLabel: "Oldest" },
      { label: "Available Date", value: "availableDate desc", directionLabel: "Newest" },
      { label: "Created", value: "createdAt desc", directionLabel: "Newest" },
    ],
    []
  );

  const statusOptions = useMemo(
    () => [
      { label: "Booked", value: "Booked" },
      { label: "Pending", value: "Pending" },
    ],
    []
  );

  const tabs = [
    { id: "all", content: "All", onAction: () => {} },
    { id: "booked", content: "Booked", onAction: () => {} },
    { id: "pending", content: "Pending", onAction: () => {} },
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
    
    // Auto-select filter based on tab
    if (tabIndex === 1) {
      setStatusFilter(["Booked"]);
    } else if (tabIndex === 2) {
      setStatusFilter(["Pending"]);
    } else {
      setStatusFilter([]);
    }
  }, []);

  const handleClearAll = useCallback(() => {
    setQueryValue("");
    setStatusFilter([]);
    setSortValue(["createdAt desc"]);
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
  const filteredBookings = useMemo(() => {
    let result = [...bookings];

    // 1. Search
    if (queryValue.trim()) {
      const lowerQuery = queryValue.toLowerCase();
      result = result.filter(
        (item) =>
          (item.company && item.company.toLowerCase().includes(lowerQuery)) ||
          (item.jobName && item.jobName.toLowerCase().includes(lowerQuery)) ||
          (item.jobNumber && item.jobNumber.toLowerCase().includes(lowerQuery)) ||
          (item.tracking_number && item.tracking_number.toLowerCase().includes(lowerQuery)) ||
          (item.addressline1 && item.addressline1.toLowerCase().includes(lowerQuery))
      );
    }

    // 2. Status Filter
    if (statusFilter.length > 0) {
      result = result.filter((item) => {
        const statusString = item.isBookingMade ? "Booked" : "Pending";
        return statusFilter.includes(statusString);
      });
    }

    // 3. Sorting
    const [sortKey] = sortValue;
    result.sort((a, b) => {
      if (sortKey === "jobName asc") return (a.jobName || "").localeCompare(b.jobName || "");
      if (sortKey === "company asc") return (a.company || "").localeCompare(b.company || "");
      
      // Date Sorting
      if (sortKey === "availableDate asc") 
        return new Date(a.availableDate || 0) - new Date(b.availableDate || 0);
      if (sortKey === "availableDate desc") 
        return new Date(b.availableDate || 0) - new Date(a.availableDate || 0);
        
      if (sortKey === "createdAt desc")
        return new Date(b.createdAt) - new Date(a.createdAt);
      
      return 0;
    });

    return result;
  }, [bookings, queryValue, statusFilter, sortValue]);

  // --- Pagination ---
  const totalPages = Math.ceil(filteredBookings.length / pageSize);
  const paginatedBookings = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredBookings.slice(start, start + pageSize);
  }, [filteredBookings, currentPage]);

  // --- Empty State ---
  const emptyStateMarkup = (
    <EmptySearchResult
      title={"No bookings found"}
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
        queryPlaceholder="Search company, job, tracking..."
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
        resourceName={{ singular: "booking", plural: "bookings" }}
        itemCount={filteredBookings.length}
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
          { title: "Company / Job" },
          { title: "Location" },
          { title: "Available Date" },
          { title: "Type" },
          { title: "Status" },
          { title: "Tracking / File" },
          { title: "Actions" },
        ]}
      >
        {paginatedBookings.map((item, index) => (
          <IndexTable.Row id={item.id} key={item.id} position={index}>
            
            {/* Company / Job */}
            <IndexTable.Cell>
              <BlockStack>
                <Text fontWeight="bold" as="span">{item.company}</Text>
                <InlineStack gap="200">
                    <Text variant="bodySm" tone="subdued" as="span">Job: {item.jobName}</Text>
                    {item.jobNumber && <Badge size="small">#{item.jobNumber}</Badge>}
                </InlineStack>
              </BlockStack>
            </IndexTable.Cell>

            {/* Location */}
            <IndexTable.Cell>
               <div style={{maxWidth: '200px', whiteSpace: 'normal'}}>
                  <Text as="span">{item.addressline1}</Text>
               </div>
            </IndexTable.Cell>

            {/* Available Date */}
            <IndexTable.Cell>
              <Text as="span">
                {item.availableDate ? new Date(item.availableDate).toLocaleDateString() : "-"}
              </Text>
            </IndexTable.Cell>

             {/* Type (Stacked Badges) */}
            <IndexTable.Cell>
               <BlockStack gap="100">
                    <Badge size="small" tone={item.assemblyType === 'Assembled' ? 'warning' : 'info'}>
                        {item.assemblyType}
                    </Badge>
                    <Badge size="small">{item.fulfilmentType}</Badge>
               </BlockStack>
            </IndexTable.Cell>

            {/* Status */}
            <IndexTable.Cell>
              <Badge
                tone={item.isBookingMade ? "success" : "attention"}
                progress={item.isBookingMade ? "complete" : "incomplete"}
              >
                {item.isBookingMade ? "Booked" : "Pending"}
              </Badge>
            </IndexTable.Cell>

            {/* Tracking / File */}
            <IndexTable.Cell>
                <BlockStack gap="100">
                    {item.tracking_number ? (
                        <Text variant="bodySm" fontWeight="bold">{item.tracking_number}</Text>
                    ) : (
                        <Text variant="bodySm" tone="subdued">-</Text>
                    )}
                    
                    {item.connote_file && (
                        <Link url={item.connote_file} target="_blank" removeUnderline>
                            <InlineStack align="center" gap="100">
                                <Icon source={NoteIcon} tone="base" />
                                <Text variant="bodySm" as="span">View File</Text>
                            </InlineStack>
                        </Link>
                    )}
                </BlockStack>
            </IndexTable.Cell>

            {/* Actions */}
            <IndexTable.Cell>
               <InlineStack gap="200">
                <Button 
                    icon={ViewIcon} 
                   url={`/app/booking/${item.id}`}
                    variant="plain" 
                    accessibilityLabel={`Edit ${item.jobName}`}
                />
           
              </InlineStack>
            </IndexTable.Cell>
          </IndexTable.Row>
        ))}
      </IndexTable>
    </Box>
  );
}