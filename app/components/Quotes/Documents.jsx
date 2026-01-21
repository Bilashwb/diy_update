import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  BlockStack,
  InlineStack,
  Button,
  Text,
  ResourceList,
  ResourceItem,
  Thumbnail,
  Link,
  ButtonGroup,
  Badge,
  Spinner,
  DropZone,
  Banner,
  Box,
  Divider
} from '@shopify/polaris';
import {
  PageIcon,
  CheckIcon,
  XIcon,
  UploadIcon,
  NoteIcon
} from '@shopify/polaris-icons';

export default function Documents({ quoteId, customer_email,readOnly }) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState(null);
  const [error, setError] = useState(null);

  // ------------------------------------------
  // 1. FETCH DOCUMENTS
  // ------------------------------------------
  const fetchDocuments = useCallback(async () => {
    if (!quoteId) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/document?quotation_id=${quoteId}`);
      const data = await res.json();
      
      if (data.status === 'success') {
        setDocuments(data.documents);
      } else {
        console.error('Error fetching documents:', data.error);
      }
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [quoteId]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  // ------------------------------------------
  // 2. HANDLE FILE DROP
  // ------------------------------------------
  const handleDrop = useCallback(
    (_dropFiles, acceptedFiles, _rejectedFiles) => {
      setFile(acceptedFiles[0]);
      setError(null);
    },
    [],
  );

  // ------------------------------------------
  // 3. UPLOAD ACTION
  // ------------------------------------------
  const handleUpload = async () => {
    if (!file) return;

    try {
      setUploading(true);
      setError(null);

      const formData = new FormData();
      formData.append('action', 'create'); // Matches your backend logic
      formData.append('quotation_id', quoteId);
      formData.append('customer_email', customer_email);
      formData.append('file', file);

      const res = await fetch('/api/document', {
        method: 'POST',
        body: formData,
      });
      
      const data = await res.json();

      if (data.status === 'success') {
        // Add new document to list immediately
        setDocuments((prev) => [data.document, ...prev]);
        setFile(null); // Reset file input
      } else {
        setError(data.error || 'Upload failed');
      }
    } catch (err) {
      setError('Network error during upload');
    } finally {
      setUploading(false);
    }
  };

  // ------------------------------------------
  // 4. UPDATE STATUS ACTION (Approve/Reject)
  // ------------------------------------------
  const handleStatusChange = async (docId, newStatus) => {
    try {
      // Optimistic UI update: update state immediately before API returns
      setDocuments((prev) =>
        prev.map((doc) =>
          doc.id === docId ? { ...doc, status: newStatus } : doc
        )
      );

      const formData = new FormData();
      formData.append('action', 'updateStatus');
      formData.append('document_id', docId);
      formData.append('status', newStatus);

      const res = await fetch('/api/document', {
        method: 'POST',
        body: formData,
      });
      
      const data = await res.json();
      
      if (data.status !== 'success') {
        // Revert on failure (optional, but good practice)
        console.error('Status update failed:', data.error);
        fetchDocuments(); 
      }
    } catch (err) {
      console.error('Status update network error:', err);
    }
  };

  return (
    <Card>
      <BlockStack gap="400">
        {/* HEADER */}
        <InlineStack gap="150" align="start">
          <Button icon={PageIcon} variant="monochromePlain" />
          <Text as="h2" variant="headingMd">
            Client Drawings & Documents
          </Text>
        </InlineStack>



        {/* LIST SECTION */}
        <div style={{ minHeight: '150px' }}>
          {loading && documents.length === 0 ? (
            <InlineStack align="center" blockAlign="center">
              <Spinner size="small" />
            </InlineStack>
          ) : (
            <ResourceList
              resourceName={{ singular: 'document', plural: 'documents' }}
              items={documents}
              emptyState={
                <Box padding="400">
                  <Text tone="subdued" alignment="center">No documents uploaded yet.</Text>
                </Box>
              }
              renderItem={(item) => {
                const { attachment, file_name, status, id } = item;
                // Determine badge tone/label
                let badgeTone = 'new';
                let badgeLabel = 'Pending';
                if (status === 1) { badgeTone = 'success'; badgeLabel = 'Approved'; }
                if (status === 2) { badgeTone = 'critical'; badgeLabel = 'Rejected'; }

                return (
                  <ResourceItem
                    id={id}
                    media={<Thumbnail source={NoteIcon} size="small" alt={file_name} />}
                    accessibilityLabel={`View details for ${file_name}`}
                  >
                    <InlineStack align="space-between" blockAlign="center">
                      <Link
                        monochrome
                        url={attachment}
                        target="_blank"
                        fontWeight="bold"
                      >
                        {file_name}
                      </Link>

                      {status === 0 ? (
                        <ButtonGroup>
                          <Button
                            icon={CheckIcon}
                            tone="success"
                            variant="plain"
                            onClick={() => handleStatusChange(id, 1)}
                            accessibilityLabel="Approve"
                          />
                          <Button
                            icon={XIcon}
                            tone="critical"
                            variant="plain"
                            onClick={() => handleStatusChange(id, 2)}
                            accessibilityLabel="Reject"
                          />
                        </ButtonGroup>
                      ) : (
                        <Badge tone={badgeTone}>{badgeLabel}</Badge>
                      )}
                    </InlineStack>
                  </ResourceItem>
                );
              }}
            />
          )}
        </div>

                {/* UPLOAD SECTION */}
      
      {
        !readOnly &&  <BlockStack gap="200">
          <DropZone onDrop={handleDrop} allowMultiple={false} label="Upload Client Document">
             {!file && <DropZone.FileUpload />}
             {file && (
                <InlineStack align="center" blockAlign="center" gap="200">
                  <Thumbnail
                    size="small"
                    alt={file.name}
                    source={NoteIcon}
                  />
                  <Text variant="bodyMd" as="span">
                    {file.name}
                  </Text>
                  <Button variant="plain" onClick={(e) => { e.stopPropagation(); setFile(null); }}>
                    Remove
                  </Button>
                </InlineStack>
             )}
          </DropZone>
          
          {file && (
            <InlineStack align="end">
              <Button 
                variant="primary" 
                icon={UploadIcon} 
                onClick={handleUpload} 
                loading={uploading}
              >
                Upload Document
              </Button>
            </InlineStack>
          )}
          
          {error && (
             <Banner tone="critical" onDismiss={() => setError(null)}>
               {error}
             </Banner>
          )}
        </BlockStack>
      }
       

        <Divider />
      </BlockStack>
    </Card>
  );
}