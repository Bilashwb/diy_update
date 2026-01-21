import { Card, BlockStack, Text, Select, Divider, Box, InlineGrid, TextField } from "@shopify/polaris";
import { CABINET_STYLES, STYLE_DIMENSIONS } from "./constants";

export function DimensionsForm({ formState, handleChange, errors,disabled=false }) {
  const activeDimensions = STYLE_DIMENSIONS[formState.cabinetStyle] || [];

  return (
    <Card>
      <BlockStack gap="400">
        <Text as="h2" variant="headingMd">Cabinet Style & Configuration</Text>
        <div style={{ maxWidth: '300px' }}>
          <Select
          disabled={disabled}
            label="Cabinet Style"
            options={CABINET_STYLES}
            value={formState.cabinetStyle}
            onChange={(val) => handleChange(val, "cabinetStyle")}
          />
        </div>
        <Divider />
        <Text as="h3" variant="headingSm" tone="subdued">Dimensions (mm)</Text>
        
        <BlockStack gap="400">
          {activeDimensions.map((dim) => (
            <Box key={dim.id}>
              <BlockStack gap="200">
                <Text fontWeight="bold">{dim.label}</Text>
                <InlineGrid columns={{ xs: 1, sm: 3 }} gap="300">
                  <TextField 
                    label="Min" type="number" suffix="mm" autoComplete="off"
                    value={formState[`${dim.id}_min`]}
                    onChange={(val) => handleChange(val, `${dim.id}_min`)}
                    error={errors[`${dim.id}_min`]}
                  />
                  <TextField 
                    label="Default" type="number" suffix="mm" autoComplete="off"
                    value={formState[`${dim.id}_default`]}
                    onChange={(val) => handleChange(val, `${dim.id}_default`)}
                    error={errors[`${dim.id}_default`]}
                  />
                  <TextField 
                    label="Max" type="number" suffix="mm" autoComplete="off"
                    value={formState[`${dim.id}_max`]}
                    onChange={(val) => handleChange(val, `${dim.id}_max`)}
                    error={errors[`${dim.id}_max`]}
                  />
                </InlineGrid>
              </BlockStack>
            </Box>
          ))}
        </BlockStack>
      </BlockStack>
    </Card>
  );
}