import { json } from "@remix-run/node";
import { useLoaderData, useFetcher } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  IndexTable,
  Badge,
  Button,
  Text,
  InlineStack,
  Link,
  Icon,
  Tooltip,
  Box,
} from "@shopify/polaris";
import {
  FileIcon,
  CheckIcon,
  XIcon,
  OrderIcon
} from "@shopify/polaris-icons";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

// --- CONSTANTS ---
const STATUS_MAP = {
  0: { label: "Pending", tone: "attention" },
  1: { label: "Approved", tone: "success" },
  2: { label: "Rejected", tone: "critical" },
};

// --- LOADER ---
export const loader = async ({ request }) => {
  await authenticate.admin(request);

  const documents = await prisma.clientDocuments.findMany({
    include: {
      quotation: {
        select: { id: true, name: true, }, // Added quoteNumber to select
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return json({ documents });
};

// --- ACTION ---
export const action = async ({ request }) => {
  await authenticate.admin(request);
  const formData = await request.formData();
  
  const id = formData.get("id");
  const newStatus = formData.get("status");
  const intent = formData.get("intent");

  if (intent === "update_status" && id && newStatus) {
    try {
      await prisma.clientDocuments.update({
        where: { id: parseInt(id) },
        data: { status: parseInt(newStatus) },
      });
      return json({ success: true });
    } catch (error) {
      return json({ error: "Failed to update status" }, { status: 500 });
    }
  }

  return json({ success: false });
};

// --- COMPONENT ---
export default function ClientDocumentsPage() {
  const { documents } = useLoaderData();
  const fetcher = useFetcher();

  const handleStatusChange = (id, status) => {
    fetcher.submit(
      { intent: "update_status", id, status },
      { method: "POST" }
    );
  };

  // Helper to get row layout
  const rowMarkup = documents.map(
    ({ id, file_name, customer_email, attachment, status, createdAt, quotation }, index) => {
      
      // Check if this specific row is being updated by fetcher
      const isUpdating = 
        fetcher.state !== "idle" && 
        Number(fetcher.formData?.get("id")) === id;

      // Optimistic UI: use fetcher data if available, otherwise db data
      const currentStatus = isUpdating 
        ? Number(fetcher.formData.get("status")) 
        : status;

      return (
        <IndexTable.Row id={id} key={id} position={index}>
          
          {/* File Name & Link */}
          <IndexTable.Cell>
            <InlineStack gap="300" blockAlign="center">
              <Box 
                padding="200" 
                background="bg-surface-secondary" 
                borderRadius="200"
              >
                <Icon source={FileIcon} tone="base" />
              </Box>
              <div style={{ maxWidth: "200px", overflow: "hidden", textOverflow: "ellipsis" }}>
                <Text fontWeight="bold" as="span">
                  {attachment ? (
                    <Link url={attachment} target="_blank" removeUnderline>
                      {file_name || "Untitled Document"}
                    </Link>
                  ) : (
                    <Text tone="subdued">{file_name || "No File"}</Text>
                  )}
                </Text>
              </div>
            </InlineStack>
          </IndexTable.Cell>

          {/* Customer Email */}
          <IndexTable.Cell>
            <Text as="span">{customer_email}</Text>
          </IndexTable.Cell>

          {/* Quotation Link */}
          <IndexTable.Cell>
            {quotation ? (
              <InlineStack gap="200" blockAlign="center">
                <Icon source={OrderIcon} tone="subdued" />
                <Link url={`/app/quote/${quotation.id}`}>
                  {quotation.quoteNumber || quotation.name || `#${quotation.id}`}
                </Link>
              </InlineStack>
            ) : (
              <Text tone="subdued">-</Text>
            )}
          </IndexTable.Cell>

          {/* Date */}
          <IndexTable.Cell>
            {new Date(createdAt).toLocaleDateString()}
          </IndexTable.Cell>

          {/* Status Badge */}
          <IndexTable.Cell>
            <Badge tone={STATUS_MAP[currentStatus]?.tone}>
              {STATUS_MAP[currentStatus]?.label}
            </Badge>
          </IndexTable.Cell>

          {/* Actions - UPDATED: Only show if Pending (0) */}
          <IndexTable.Cell>
            <InlineStack gap="200" align="end">
              {currentStatus === 0 ? (
                <>
                  <Tooltip content="Approve Document">
                    <Button
                      icon={CheckIcon}
                      onClick={() => handleStatusChange(id, 1)}
                      variant="primary"
                      tone="success"
                      size="slim"
                      disabled={isUpdating}
                    />
                  </Tooltip>
                  <Tooltip content="Reject Document">
                    <Button
                      icon={XIcon}
                      onClick={() => handleStatusChange(id, 2)}
                      variant="primary"
                      tone="critical"
                      size="slim"
                      disabled={isUpdating}
                    />
                  </Tooltip>
                </>
              ) : (
                <Text tone="subdued">-</Text>
              )}
            </InlineStack>
          </IndexTable.Cell>
        </IndexTable.Row>
      );
    }
  );

  return (
    <Page backAction={{ url: "/app/operations" }}  title="Client Documents" fullWidth>
      <Layout>
        <Layout.Section>
          <Card padding="0">
            {documents.length === 0 ? (
                <Box padding="400">
                    <Text alignment="center" tone="subdued">No documents found.</Text>
                </Box>
            ) : (
                <IndexTable
                resourceName={{ singular: "document", plural: "documents" }}
                itemCount={documents.length}
                headings={[
                    { title: "File" },
                    { title: "Customer Email" },
                    { title: "Related Quote" },
                    { title: "Uploaded" },
                    { title: "Status" },
                    { title: "Actions", alignment: "end" },
                ]}
                selectable={false}
                >
                {rowMarkup}
                </IndexTable>
            )}
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}