import {
  Card,
  BlockStack,
  InlineStack,
  Text,
  Button,
} from '@shopify/polaris';
import { FolderIcon, ProductIcon } from '@shopify/polaris-icons';

const cardStyle = {
  flex: 1,
  padding: '12px',
  border: '1px solid #e1e3e5',
  borderRadius: '8px',
};

const LEVELS = [
  {
    icon: FolderIcon,
    tone: 'info',
    title: 'Level 1: Room Categories',
    description: 'Kitchen, Laundry, Vanity, Wardrobe, Outdoor Kitchen',
    footer: 'Creates: /shop/kitchen',
  },
  {
    icon: FolderIcon,
    tone: 'success',
    title: 'Level 2: Cabinet Types',
    description: 'Base, Wall, Pantry, Specialty',
    footer: 'Creates: /shop/kitchen/base',
  },
  {
    icon: ProductIcon,
    tone: 'attention',
    title: 'Level 3: Subcategories',
    description: 'Doors, Drawers, Shelving',
    footer: 'For filtering within types',
  },
];

export default function CategoryIntroduction() {
  return (
    <Card>
      <BlockStack gap="400">
        <Text variant="headingMd" as="h2">
          How It Works
        </Text>

        <InlineStack gap="400" align="start" wrap={false}>
          {LEVELS.map(({ icon, tone, title, description, footer }) => (
            <div key={title} style={cardStyle}>
              <BlockStack gap="400">
                <InlineStack gap="200">
                  <Button
                    variant="monochromePlain"
                    icon={icon}
                    tone={tone}
                    accessibilityLabel={title}
                  />
                  <Text variant="bodySm" fontWeight="bold">
                    {title}
                  </Text>
                </InlineStack>

                <BlockStack gap="200">
                  <Text variant="bodySm" tone="subdued">
                    {description}
                  </Text>
                  <Text variant="bodyXs" tone="subdued">
                    {footer}
                  </Text>
                </BlockStack>
              </BlockStack>
            </div>
          ))}
        </InlineStack>
      </BlockStack>
    </Card>
  );
}
