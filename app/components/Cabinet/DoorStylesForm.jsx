import React from "react";
import {
  Card,
  BlockStack,
  Text,
  Banner,
  Checkbox,
  InlineStack,
  InlineGrid,
  Thumbnail,
  Button,
  DropZone,
  Box,
  Badge,
  Tooltip,
  Divider,
} from "@shopify/polaris";
import { NoteIcon, UploadIcon, XCircleIcon } from "@shopify/polaris-icons";

export function DoorStylesForm({
  doorStylesData,
  doorSelections,
  handleToggle,
  handleDrop,
  handleRemove,
}) {
  return (
    <Card>
      <BlockStack gap="500">
        <BlockStack gap="200">
          <Text as="h2" variant="headingMd">
            Door Style Configuration
          </Text>
          <Text as="p" tone="subdued">
            Select the door styles available for this cabinet. You can optionally upload a
            custom image to override the default style preview.
          </Text>
        </BlockStack>

        {(!doorStylesData || doorStylesData.length === 0) ? (
          <Banner
            tone="warning"
            title="No door styles found"
            action={{ content: "Create Door Style", url: "/app/door_styles" }}
          >
            <p>
              No door styles were found in your database. Please create a style
              first.
            </p>
          </Banner>
        ) : (
          <BlockStack gap="400">
            {doorStylesData.map((style) => {
              const isSelected = doorSelections[style.id]?.selected || false;
              const currentFile = doorSelections[style.id]?.file;
              const previewUrl = doorSelections[style.id]?.preview;
              const activeImage = previewUrl || style.image || NoteIcon;

              return (
                <Box
                  key={style.id}
                  padding="400"
                  background={isSelected ? "bg-surface-secondary" : "bg-surface"}
                  borderColor={isSelected ? "border-interactive-active" : "border"}
                  borderWidth={isSelected ? "050" : "025"}
                  borderRadius="300"
                >
                  <BlockStack gap="400">
                    {/* Header Section: Checkbox, Name, Price, Status */}
                    <InlineGrid columns={["auto", "1fr", "auto"]} gap="400" alignItems="start">
                      <Checkbox
                        labelHidden
                        checked={isSelected}
                        onChange={() => handleToggle(style.id)}
                      />

                      <BlockStack gap="100">
                        <InlineStack gap="200" align="start" blockAlign="center">
                          <Text variant="headingSm" as="h3">{style.name}( {style.thickness}mm)</Text>
                          {style.status ? (
                            <Badge tone="success" size="small">Active</Badge>
                          ) : (
                            <Badge tone="critical" size="small">Inactive</Badge>
                          )}
                        </InlineStack>
                        <Text as="span" tone="subdued" variant="bodySm">
                          {style.description || "No description available."}
                        </Text>
                      </BlockStack>

                      <Text fontWeight="bold" variant="bodyLg">
                        ${style.price.toFixed(2)}
                      </Text>
                    </InlineGrid>

                    {/* Details Section: Only show if selected to reduce noise */}
                    {isSelected && (
                      <>
                        <Divider />

                        <InlineGrid columns={{ xs: 1, md: 2 }} gap="400">
                          {/* Left Column: Technical Specs */}
                          <BlockStack gap="300">
                            <Box paddingBlockStart="100">
                              <Text variant="bodyXs" tone="subdued" marginBlockEnd="100">Available Colors</Text>
                              <div style={{ marginTop: '1%' }}>
                                <InlineStack gap="200" wrap>
                                  {style.colors && style.colors.length > 0 ? (
                                    style.colors.map((color) => (
                                      <Tooltip
                                        key={color.id}
                                        content={`${color.name} ${color.surcharge > 0 ? `(+$${color.surcharge})` : ''}`}
                                      >
                                        <div
                                          style={{
                                            width: '24px',
                                            height: '24px',
                                            borderRadius: '50%',
                                            backgroundColor: color.hexcode,
                                            border: '1px solid #e1e3e5',
                                            boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
                                          }}
                                        />
                                      </Tooltip>
                                    ))
                                  ) : (
                                    <Text variant="bodySm" tone="subdued">No specific colors linked.</Text>
                                  )}
                                </InlineStack>
                              </div>
                            </Box>
                          </BlockStack>

                          {/* Right Column: Image Management */}
                          <BlockStack gap="300">
                            <Text variant="headingXs" as="h4" tone="subdued">Preview Image</Text>

                            <div style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
                              {/* The Preview */}
                              <Box
                                border="border"
                                borderRadius="200"
                                overflowX="hidden"
                                overflowY="hidden"
                                background="bg-fill-tertiary"
                                minWidth="80px"
                              >
                                <Thumbnail
                                  size="large"
                                  source={activeImage}
                                  alt={style.name}
                                />
                              </Box>

                              {/* The DropZone */}
                              <div style={{ flex: 1 }}>
                                {currentFile ? (
                                  <BlockStack gap="200">
                                    <Text variant="bodySm" tone="success" fontWeight="bold">
                                      Custom image uploaded
                                    </Text>
                                    <Text variant="bodyXs" tone="subdued" breakWord>
                                      {currentFile.name}
                                    </Text>
                                    <Button
                                      icon={XCircleIcon}
                                      tone="critical"
                                      variant="plain"
                                      onClick={() => handleRemove(style.id)}
                                      size="slim"
                                    >
                                      Remove Upload Image
                                    </Button>
                                  </BlockStack>
                                ) : (

                                  <div style={{ width: 40, height: 40 }}>
                                    <DropZone
                                      allowMultiple={false}
                                      onDrop={(_f, accepted) => handleDrop(style.id, _f, accepted)}
                                      accept="image/*"
                                      type="image"

                                    >
                                      <DropZone.FileUpload />
                                    </DropZone>
                                  </div>

                                )}
                              </div>
                            </div>
                          </BlockStack>
                        </InlineGrid>
                      </>
                    )}
                  </BlockStack>
                </Box>
              );
            })}
          </BlockStack>
        )}
      </BlockStack>
    </Card>
  );
}