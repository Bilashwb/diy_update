import { BlockStack, Card, InlineGrid, Select, Checkbox, Text, FormLayout } from "@shopify/polaris";

export function OrganizationForm({ formState, handleChange, errors, roomOptions, categoryOptions, subCategoryOptions }) {
  return (
    <BlockStack gap="800">
      <Card>
        <InlineGrid columns={2} gap="500">
          <Select
            label="Status"
            options={[{ label: "Active", value: "1" }, { label: "Draft", value: "0" }]}
            value={formState.status}
            onChange={(val) => handleChange(val, "status")}
          />
          <div style={{ marginTop: '30px' }}>
            <Checkbox 
              label="Featured Product" 
              checked={formState.isFeatured}
              onChange={(val) => handleChange(val, "isFeatured")}
            />
          </div>
        </InlineGrid>
      </Card>

      <Card>
        <BlockStack gap="400">
          <Text as="h2" variant="headingMd">Category & Sub Category</Text>
          <FormLayout>
            <Select
              label="Room"
              requiredIndicator
              options={roomOptions}
              onChange={(val) => handleChange(val, "room")}
              value={formState.room}
              error={errors.room}
            />
            <FormLayout.Group condensed>
              <Select
                label="Category"
                requiredIndicator
                options={categoryOptions}
                onChange={(val) => handleChange(val, "category")}
                value={formState.category}
                error={errors.category}
                disabled={!formState.room}
              />
              <Select
                label="Sub Category"
                options={subCategoryOptions}
                onChange={(val) => handleChange(val, "subcategory")}
                value={formState.subcategory}
                disabled={!formState.category || subCategoryOptions.length <= 1}
              />
            </FormLayout.Group>
          </FormLayout>
        </BlockStack>
      </Card>
    </BlockStack>
  );
}