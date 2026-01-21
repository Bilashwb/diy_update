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
  Icon,
  Link,
} from "@shopify/polaris";
import { ViewIcon, FileIcon, OrderIcon } from "@shopify/polaris-icons";

// --- CONSTANTS ---
// Mapping database integers to UI Labels and Colors
const STATUS_MAP = {
  0: { label: "Pending", value: "0", tone: "attention" },
  1: { label: "Approved", value: "1", tone: "success" },
  2: { label: "Rejected", value: "2", tone: "critical" },
};

export default function ClientDocumentsTable({ documents = [] }) {
  const { mode, setMode } = useSetIndexFiltersMode();

  // --- State Management ---
  const [queryValue, setQueryValue] = useState("");
  const [sortValue, setSortValue] = useState(["createdAt desc"]); // Default to newest
  const [selectedTab, setSelectedTab] = useState(0);
  const [statusFilter, setStatusFilter] = useState([]); // Array of strings ["0", "1"]
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // --- Configuration ---
  const sortOptions = useMemo(
    () => [
      { label: "File Name", value: "file_name asc", directionLabel: "A-Z" },
      { label: "File Name", value: "file_name desc", directionLabel: "Z-A" },
      { label: "Email", value: "email asc", directionLabel: "A-Z" },
      { label: "Date Uploaded", value: "createdAt desc", directionLabel: "Newest" },
      { label: "Date Uploaded", value: "createdAt asc", directionLabel: "Oldest" },
    ],
    []
  );

  const statusOptions = useMemo(
    () => [
      { label: "Pending", value: "0" },
      { label: "Approved", value: "1" },
      { label: "Rejected", value: "2" },
    ],
    []
  );

  const tabs = [
    { id: "all", content: "All", onAction: () => {} },
    { id: "pending", content: "Pending", onAction: () => {} },
    { id: "approved", content: "Approved", onAction: () => {} },
    { id: "rejected", content: "Rejected", onAction: () => {} },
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
    // Auto-apply filters based on tabs
    if (tabIndex === 1) setStatusFilter(["0"]); // Pending
    else if (tabIndex === 2) setStatusFilter(["1"]); // Approved
    else if (tabIndex === 3) setStatusFilter(["2"]); // Rejected
    else setStatusFilter([]); // All
  }, []);

  const handleClearAll = useCallback(() => {
    setQueryValue("");
    setStatusFilter([]);
    setSortValue(["createdAt desc"]);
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
            label: `Status: ${statusFilter
              .map((val) => STATUS_MAP[val]?.label)
              .join(", ")}`,
            onRemove: () => setStatusFilter([]),
          },
        ]
      : [];

  // --- Data Processing ---
  const filteredDocuments = useMemo(() => {
    let result = [...documents];

    // 1. Search Query
    if (queryValue.trim()) {
      const lowerQuery = queryValue.toLowerCase();
      result = result.filter(
        (doc) =>
          (doc.file_name && doc.file_name.toLowerCase().includes(lowerQuery)) ||
          (doc.customer_email && doc.customer_email.toLowerCase().includes(lowerQuery)) ||
          (doc.quotation?.quoteNumber && doc.quotation.quoteNumber.toLowerCase().includes(lowerQuery))
      );
    }

    // 2. Status Filter
    if (statusFilter.length > 0) {
      // Convert document status (int) to string for comparison with filter
      result = result.filter((doc) => statusFilter.includes(String(doc.status)));
    }

    // 3. Sorting
    const [sortKey] = sortValue;
    result.sort((a, b) => {
      if (sortKey === "file_name asc") return (a.file_name || "").localeCompare(b.file_name || "");
      if (sortKey === "file_name desc") return (b.file_name || "").localeCompare(a.file_name || "");
      if (sortKey === "email asc") return (a.customer_email || "").localeCompare(b.customer_email || "");
      if (sortKey === "createdAt desc") return new Date(b.createdAt) - new Date(a.createdAt);
      if (sortKey === "createdAt asc") return new Date(a.createdAt) - new Date(b.createdAt);
      return 0;
    });

    return result;
  }, [documents, queryValue, statusFilter, sortValue]);

  // Pagination
  const totalPages = Math.ceil(filteredDocuments.length / pageSize);
  const paginatedDocuments = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredDocuments.slice(start, start + pageSize);
  }, [filteredDocuments, currentPage]);

  const emptyStateMarkup = (
    <EmptySearchResult
      title={"No documents found"}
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
        queryPlaceholder="Search file, email, or quote..."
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
        resourceName={{ singular: "document", plural: "documents" }}
        itemCount={filteredDocuments.length}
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
          { title: "File Name" },
          { title: "Customer Email" },
          { title: "Related Quote" },
          { title: "Uploaded Date" },
          { title: "Status" },
          { title: "Actions" },
        ]}
      >
        {paginatedDocuments.map((item, index) => {
          const statusConfig = STATUS_MAP[item.status] || STATUS_MAP[0];

          return (
            <IndexTable.Row id={item.id} key={item.id} position={index}>
              {/* File Name */}
              <IndexTable.Cell>
                <InlineStack gap="300" blockAlign="center">
                  <Box padding="200" background="bg-surface-secondary" borderRadius="200">
                    <Icon source={FileIcon} tone="base" />
                  </Box>
                  <Text fontWeight="bold">{item.file_name || "Untitled"}</Text>
                </InlineStack>
              </IndexTable.Cell>

              {/* Customer Email */}
              <IndexTable.Cell>
                <Text>{item.customer_email}</Text>
              </IndexTable.Cell>

              {/* Related Quote */}
              <IndexTable.Cell>
                {item.quotation ? (
                   <InlineStack gap="200" blockAlign="center">
                     <Icon source={OrderIcon} tone="subdued" />
                     <Link url={`/app/quotes/${item.quotation.id}`} removeUnderline>
                        {item.quotation.quoteNumber || `#${item.quotation.id}`}
                     </Link>
                   </InlineStack>
                ) : (
                  <Text tone="subdued">-</Text>
                )}
              </IndexTable.Cell>

              {/* Created At */}
              <IndexTable.Cell>
                <Text variant="bodySm" tone="subdued">
                  {new Date(item.createdAt).toLocaleDateString()}
                </Text>
              </IndexTable.Cell>

              {/* Status */}
              <IndexTable.Cell>
                <Badge tone={statusConfig.tone}>
                  {statusConfig.label}
                </Badge>
              </IndexTable.Cell>

              {/* Action - View Attachment */}
              <IndexTable.Cell>
                {item.attachment ? (
                  <Button
                    icon={ViewIcon}
                    size="slim"
                    variant="plain"
                    url={item.attachment}
                    target="_blank"
                    accessibilityLabel={`View ${item.file_name}`}
                  />
                ) : (
                  <Text tone="subdued">-</Text>
                )}
              </IndexTable.Cell>
            </IndexTable.Row>
          );
        })}
      </IndexTable>
    </Box>
  );
}