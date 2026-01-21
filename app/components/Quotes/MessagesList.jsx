import React, { useEffect, useState, useCallback } from 'react';
import {
  BlockStack,
  Box,
  Text,
  InlineStack,
  Icon,
  Divider,
  Card,
  Button,
  TextField,
  InlineGrid,
  DropZone,
  Spinner,
  Thumbnail, // <--- Added Thumbnail import
} from '@shopify/polaris';
import { ChatIcon, SendIcon, NoteIcon, ViewIcon } from '@shopify/polaris-icons'; // <--- Added NoteIcon import

export default function MessagesList({ quoteId, customer_email,readOnly }) {
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  /* ---------------- FETCH MESSAGES (LOADER) ---------------- */
  useEffect(() => {
    if (!quoteId) return;

    const fetchMessages = async () => {
      try {
        setLoading(true);
        const res = await fetch(
          `/api/messages?quotation_id=${quoteId}`
        );
        const data = await res.json();
        setMessages(data.status === 'success' ? data.messages : []);
      } catch (err) {
        console.error('Failed to fetch messages', err);
      } finally {
        setLoading(false);
      }
    };

    fetchMessages();
  }, [quoteId]);

  /* ---------------- SEND MESSAGE (ACTION) ---------------- */
  const handleSend = async () => {
    if (!reply.trim() || sending) return;

    try {
      setSending(true);

      const formData = new FormData();
      formData.append('quotation_id', quoteId);
      formData.append('message', reply);
      formData.append('sender', 'admin');

      if (file) {
        formData.append('file', file);
      }

      const res = await fetch('/api/messages', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (data.status === 'success') {
        setMessages((prev) => [...prev, data.message]);
        setReply('');
        setFile(null);
      }
    } catch (err) {
      console.error('Failed to send message', err);
    } finally {
      setSending(false);
    }
  };

  /* ---------------- FILE HANDLERS ---------------- */
  const handleDrop = useCallback(
    (_dropFiles, acceptedFiles, _rejectedFiles) => {
      if (acceptedFiles && acceptedFiles.length > 0) {
        setFile(acceptedFiles[0]);
      }
    },
    []
  );

  const handleRemoveFile = () => setFile(null);

  // Helper to determine if the file is an image for preview purposes
  const validImageTypes = ['image/gif', 'image/jpeg', 'image/png'];

  return (
    <Card>
      <BlockStack gap="400">
        {/* ---------- HEADER ---------- */}
        <InlineStack align="start" gap="200">
          <Button icon={ChatIcon} variant="monochromePlain" />
          <Text as="h2" variant="headingMd">
            Messages & Change Requests
          </Text>
        </InlineStack>

        {/* ---------- LOADING ---------- */}
        {loading && (
          <InlineStack align="center">
            <Spinner />
          </InlineStack>
        )}

        {/* ---------- EMPTY STATE ---------- */}
        {!loading && messages.length === 0 && (
          <Box padding="800" background="bg-surface-secondary" borderRadius="200">
            <BlockStack align="center" inlineAlign="center">
              <Icon source={ChatIcon} tone="subdued" />
              <Text tone="subdued">
                No messages or change requests for this quote yet.
              </Text>
            </BlockStack>
          </Box>
        )}

        {/* ---------- MESSAGE LIST ---------- */}
        {messages.length > 0 && (
          <BlockStack gap="400">
            {messages.map((msg) =>
              msg.sender === 'admin' ? (
                <InlineStack key={msg.id} align="end">
                  <Box
                    padding="400"
                    background="bg-surface-brand"
                    borderRadius="200"
                    maxWidth="75%"
                  >
                    <BlockStack gap="100">
                      <Text fontWeight="semibold">You</Text>
                      <Text>{msg.message}</Text>
                      <Text tone="text-inverse-secondary" variant="bodySm">
                        {new Date(msg.createdAt).toLocaleString()}
                      </Text>
                      {
                      msg.attachment && <Button size='micro' download variant='monochromePlain' target='_blank' url={ msg.attachment} icon={ViewIcon}>Attachement</Button>
                    }
                    </BlockStack>
                  </Box>
                </InlineStack>
              ) : (
                <Box
                  key={msg.id}
                  padding="400"
                  background="bg-surface-secondary"
                  borderRadius="200"
                  maxWidth="75%"
                >
                  <BlockStack gap="100">
                    <Text fontWeight="semibold">Customer</Text>
                    <Text>{msg.message}</Text>
                    <Text tone="subdued" variant="bodySm">
                      {new Date(msg.createdAt).toLocaleString()}
                    </Text>
                    {
                      msg.attachment && <Button size='micro' download variant='monochromePlain' target='_blank' url={ msg.attachment} icon={ViewIcon}>Attachement</Button>
                    }
                  </BlockStack>
                </Box>
              )
            )}
          </BlockStack>
        )}

        <Divider />

        {/* ---------- REPLY SECTION ---------- */}
      
      {
        !readOnly && <BlockStack gap="200">
          <Text variant="headingSm">Send Reply</Text>

          <TextField
            value={reply}
            onChange={setReply}
            multiline={2}
            placeholder="Type your reply to the customer..."
            autoComplete="off"
          />

          <DropZone onDrop={handleDrop} allowMultiple={false}>
            {file ? (
              <Box padding="400">
                <InlineStack gap="400" align="center" blockAlign="center">
                  <Thumbnail
                    size="small"
                    alt={file.name}
                    source={
                      validImageTypes.includes(file.type)
                        ? window.URL.createObjectURL(file)
                        : NoteIcon
                    }
                  />
                  <BlockStack gap="050">
                    <Text variant="bodyMd" fontWeight="bold" as="span">
                      {file.name}
                    </Text>
                    <Text variant="bodySm" tone="subdued" as="span">
                      {file.size} bytes
                    </Text>
                  </BlockStack>
                   {/* Using a simple Button instead of DropZone.Item's remove logic */}
                   <Button onClick={handleRemoveFile} variant="plain" tone="critical">
                      Remove
                   </Button>
                </InlineStack>
              </Box>
            ) : (
              <DropZone.FileUpload />
            )}
          </DropZone>

          <InlineGrid columns={2}>
            <InlineStack gap="200">
              <Button
                icon={SendIcon}
                variant="primary"
                onClick={handleSend}
                disabled={!reply.trim() || sending}
                loading={sending}
              >
                Send Reply
              </Button>
            </InlineStack>
          </InlineGrid>
        </BlockStack>
      }
        


      </BlockStack>
    </Card>
  );
}