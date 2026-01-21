import { useState, useMemo, useCallback } from 'react';
import {
  IndexTable,
  Badge,
  Button,
  IndexFilters,
  useSetIndexFiltersMode,
  ChoiceList,
  Box,
  Text,
  InlineStack,
} from '@shopify/polaris';
import { CheckIcon, EditIcon, ViewIcon, XCircleIcon } from '@shopify/polaris-icons';

export default function QuoteTable({ quotes }) {
  const resourceName = {
    singular: 'quote',
    plural: 'quotes',
  };

  const { mode, setMode } = useSetIndexFiltersMode();
  const [queryValue, setQueryValue] = useState('');
  const [selectedTab, setSelectedTab] = useState(0);
  const [statusFilter, setStatusFilter] = useState([]);
  const [sortValue, setSortValue] = useState(['createdAt desc']);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // --- Helpers for Status Conversion ---
  // Model: 0-draft, 1-active, 2-pending, 3-complete
  const resolveStatusLabel = (statusInt) => {
    switch (statusInt) {
      case 0: return 'Draft';
      case 1: return 'Active';
      case 2: return 'Pending';
      case 3: return 'Complete';
      default: return 'Unknown';
    }
  };

  const resolveStatusTone = (statusInt) => {
    switch (statusInt) {
      case 0: return undefined; // Grey/Neutral
      case 1: return 'info';    // Blue
      case 2: return 'attention'; // Yellow
      case 3: return 'success'; // Green
      default: return undefined;
    }
  };

  const calculateExpiry = (createdAt, validityDays) => {
    const date = new Date(createdAt);
    date.setDate(date.getDate() + validityDays);
    return date.toLocaleDateString();
  };

  // --- Handlers ---
  const handleFiltersQueryChange = useCallback((value) => {
    setQueryValue(value);
    setCurrentPage(1);
  }, []);

  const handleStatusChange = useCallback((value) => {
    setStatusFilter(value);
    setCurrentPage(1);
  }, []);

  const handleSortChange = useCallback((value) => {
    setSortValue(value);
    setCurrentPage(1);
  }, []);

  const handleTabChange = useCallback((tabIndex) => {
    setSelectedTab(tabIndex);
    setCurrentPage(1);

    // Auto-apply filters based on tab (matching integer statuses)
    // 0: All, 1: Draft (0), 2: Active (1), 3: Pending (2), 4: Complete (3)
    if (tabIndex === 1) setStatusFilter(['0']); // Draft
    else if (tabIndex === 2) setStatusFilter(['1']); // Active
    else if (tabIndex === 3) setStatusFilter(['2']); // Pending
    else if (tabIndex === 4) setStatusFilter(['3']); // Complete
    else setStatusFilter([]);
  }, []);

  const handleClearAll = useCallback(() => {
    setStatusFilter([]);
    setQueryValue('');
    setSortValue(['createdAt desc']);
    setSelectedTab(0);
    setCurrentPage(1);
  }, []);

  // --- Configuration ---
  const tabs = [
    { id: 'all', content: 'All', onAction: () => { } },
    { id: 'draft', content: 'Draft', onAction: () => { } },
    { id: 'active', content: 'Active', onAction: () => { } },
    { id: 'pending', content: 'Pending', onAction: () => { } },
    { id: 'complete', content: 'Complete', onAction: () => { } },
  ];

  const sortOptions = [
    { label: 'Date Created', value: 'createdAt desc', directionLabel: 'Newest first' },
    { label: 'Date Created', value: 'createdAt asc', directionLabel: 'Oldest first' },
    { label: 'Name', value: 'name asc', directionLabel: 'A-Z' },
    { label: 'Name', value: 'name desc', directionLabel: 'Z-A' },
    { label: 'Company', value: 'company asc', directionLabel: 'A-Z' },
    { label: 'Company', value: 'company desc', directionLabel: 'Z-A' },
  ];

  // Values strictly as strings for ChoiceList, mapped to Int logic later
  const statusOptions = [
    { label: 'Draft', value: '0' },
    { label: 'Active', value: '1' },
    { label: 'Pending', value: '2' },
    { label: 'Complete', value: '3' },
  ];

  // --- Filter Definitions ---
  const filters = [
    {
      key: 'status',
      label: 'Status',
      filter: (
        <ChoiceList
          title="Status"
          titleHidden
          allowMultiple
          choices={statusOptions}
          selected={statusFilter}
          onChange={(value) => {
            setStatusFilter(value);
            // Sync tabs logic based on single selection
            if (value.length === 1) {
              const val = value[0];
              if (val === '0') setSelectedTab(1);
              else if (val === '1') setSelectedTab(2);
              else if (val === '2') setSelectedTab(3);
              else if (val === '3') setSelectedTab(4);
              else setSelectedTab(0);
            } else {
              setSelectedTab(0);
            }
          }}
        />
      ),
      shortcut: true,
    },
  ];

  // Applied Filters Badges
  const appliedFilters = [];
  if (statusFilter.length > 0) {
    appliedFilters.push({
      key: 'status',
      label: `Status: ${statusFilter.map(s => resolveStatusLabel(parseInt(s))).join(', ')}`,
      onRemove: () => {
        setStatusFilter([]);
        setSelectedTab(0);
      },
    });
  }

  // --- Filtering & Sorting Logic ---
  const filteredQuotes = useMemo(() => {
    let filtered = [...quotes];

    // Search Query (Name, ID, Email, Company)
    if (queryValue.trim()) {
      const lowerQuery = queryValue.toLowerCase();
      filtered = filtered.filter(q =>
        (q.id && q.id.toString().includes(lowerQuery)) ||
        (q.name && q.name.toLowerCase().includes(lowerQuery)) ||
        (q.email && q.email.toLowerCase().includes(lowerQuery)) ||
        (q.company && q.company.toLowerCase().includes(lowerQuery))
      );
    }

    // Status Filter (Compare as Int)
    if (statusFilter.length > 0) {
      const statusInts = statusFilter.map(s => parseInt(s));
      filtered = filtered.filter(q => statusInts.includes(q.status));
    }

    // Sorting
    const [sortKey] = sortValue;
    filtered.sort((a, b) => {
      if (sortKey === 'createdAt asc') return new Date(a.createdAt) - new Date(b.createdAt);
      if (sortKey === 'createdAt desc') return new Date(b.createdAt) - new Date(a.createdAt);
      if (sortKey === 'name asc') return a.name.localeCompare(b.name);
      if (sortKey === 'name desc') return b.name.localeCompare(a.name);
      if (sortKey === 'company asc') return (a.company || '').localeCompare(b.company || '');
      if (sortKey === 'company desc') return (b.company || '').localeCompare(a.company || '');
      return 0;
    });

    return filtered;
  }, [quotes, queryValue, statusFilter, sortValue]);

  // Pagination
  const totalPages = Math.ceil(filteredQuotes.length / pageSize);
  const paginatedQuotes = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredQuotes.slice(start, start + pageSize);
  }, [currentPage, filteredQuotes]);

  return (
    <Box borderRadius="200" borderColor="border" borderWidth="025" borderStyle="solid" overflowX='hidden' overflowY='hidden'>
      <IndexFilters
        sortOptions={sortOptions}
        sortSelected={sortValue}
        onSort={handleSortChange}
        queryValue={queryValue}
        queryPlaceholder="Search ID, customer, email..."
        onQueryChange={handleFiltersQueryChange}
        onQueryClear={() => {
          setQueryValue('');
          setCurrentPage(1);
        }}
        cancelAction={{
          onAction: () => { setQueryValue(''); setCurrentPage(1); },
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
        resourceName={resourceName}
        itemCount={filteredQuotes.length}
        selectedItemsCount={0}
        selectable={false}
        pagination={{
          hasPrevious: currentPage > 1,
          onPrevious: () => setCurrentPage(prev => Math.max(prev - 1, 1)),
          hasNext: currentPage < totalPages,
          onNext: () => setCurrentPage(prev => Math.min(prev + 1, totalPages)),
        }}
        headings={[
          { title: 'ID' },
          { title: 'Customer' },
          { title: 'Company' },
          { title: 'Status' },
          { title: 'Created' },
          { title: 'Valid Until' },
          { title: 'Action' },
        ]}
      >
        {paginatedQuotes.map((quote, index) => (
          <IndexTable.Row id={quote.id.toString()} key={quote.id} position={index}>
            <IndexTable.Cell>
              <Text variant="bodyMd" fontWeight="bold" as="span">
                #{quote.id}
              </Text>
            </IndexTable.Cell>

            <IndexTable.Cell>
              <Box>
                <Text variant="bodyMd" fontWeight="bold">{quote.name}</Text>
                <Text variant="bodySm" tone="subdued">{quote.email}</Text>
              </Box>
            </IndexTable.Cell>

            <IndexTable.Cell>
              {quote.company || '-'}
            </IndexTable.Cell>

            <IndexTable.Cell>
              <Badge tone={resolveStatusTone(quote.status)}>
                {resolveStatusLabel(quote.status)}
              </Badge>
            </IndexTable.Cell>

            <IndexTable.Cell>
              {new Date(quote.createdAt).toLocaleDateString()}
            </IndexTable.Cell>

            <IndexTable.Cell>
              {calculateExpiry(quote.createdAt, quote.validity)}
            </IndexTable.Cell>

            <IndexTable.Cell>
              <Button
                variant="monochromePlain"
                icon={ViewIcon}
                size="slim"
                url={`/app/quote/${quote.id}`}
                accessibilityLabel="Edit quote"
              />
            </IndexTable.Cell>
          </IndexTable.Row>
        ))}
      </IndexTable>
    </Box>
  );
}