import { Card, BlockStack, Text, FormLayout, TextField } from "@shopify/polaris";

export function BasicInfoForm({ formState, handleChange, errors }) {
  return (
    <Card>
      <BlockStack gap="400">
        <Text as="h2" variant="headingMd">Basic Information</Text>
        <FormLayout>
          <TextField
            label="Name"
            value={formState.name}
            onChange={(val) => handleChange(val, "name")}
            autoComplete="name"
            requiredIndicator
            error={errors.name}
            placeholder="e.g. Standard Base Cabinet"
          />
          <TextField
            label="Description"
            value={formState.description}
            onChange={(val) => handleChange(val, "description")}
            multiline={4}
            autoComplete="off"
          />
          <TextField
            label="Base Price"
            value={formState.basePrice}
            onChange={(val) => handleChange(val, "basePrice")}
            type="number"
            prefix="$"
            autoComplete="off"
            requiredIndicator
            error={errors.basePrice}
          />
        </FormLayout>
      </BlockStack>
    </Card>
  );
}