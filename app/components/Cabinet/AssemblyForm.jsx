import { Card, BlockStack, Text, Box, Checkbox, InlineGrid, TextField } from "@shopify/polaris";

export function AssemblyForm({ formState, handleChange, errors }) {
  return (
    <Card>
      <BlockStack gap="100">
        <Text as="h2" variant="headingMd">Assembly Options</Text>
        <Box paddingBlockStart="200" paddingBlockEnd="400">
          <Checkbox 
            label="Assembly available for this cabinet"
            checked={formState.assemblyAvailable}
            onChange={(val) => handleChange(val, "assemblyAvailable")}
          />
        </Box>
      </BlockStack>

      {formState.assemblyAvailable && (
        <div style={{ marginTop: '1%' }}>
          <InlineGrid columns={2} gap="400">
            <TextField 
              type="number" 
              label="Carcass Only Assembly ($)" 
              prefix="AUD"
              value={formState.priceCarcass}
              onChange={(val) => handleChange(val, "priceCarcass")}
              error={errors.priceCarcass}
              autoComplete="off"
            />
            <TextField 
              type="number" 
              label="Complete Assembly ($)" 
              prefix="AUD"
              value={formState.priceComplete}
              onChange={(val) => handleChange(val, "priceComplete")}
              error={errors.priceComplete}
              autoComplete="off"
            />
          </InlineGrid>
        </div>
      )}
    </Card>
  );
}