import {
  Card,
  Text,
  Layout,
  Badge,
  Box,
  BlockStack,
  InlineStack,
} from '@shopify/polaris';

export default function ActivityAndHealth({ recentActivity, systemHealth }) {
  return (
    <Layout>
      {/* Recent Activity */}
      <Layout.Section variant="oneHalf">
        <Card>
          <BlockStack gap="500">
            <BlockStack gap="100">
              <Text variant="headingMd">Recent Activity</Text>
              <Text variant="bodySm" tone="subdued">
                Latest system activity and user actions
              </Text>
            </BlockStack>

            <BlockStack gap="400">
              {recentActivity.map((activity, index) => (
                <InlineStack
                  key={index}
                  align="space-between"
                  wrap={false}
                >
                  <InlineStack gap="400" wrap={false}>
                    <Box
                      minHeight="0.5rem"
                      minWidth="0.5rem"
                      borderRadius="full"
                      style={{ backgroundColor: activity.dotColor, marginTop: '6px' }}
                    />
                    <BlockStack gap="050">
                      <Text variant="bodyMd" fontWeight="semibold">
                        {activity.title}
                      </Text>
                      <Text variant="bodySm" tone="subdued">
                        {activity.subtitle}
                      </Text>
                    </BlockStack>
                  </InlineStack>

                  <Text variant="bodyXs" tone="subdued">
                    {activity.time}
                  </Text>
                </InlineStack>
              ))}
            </BlockStack>
          </BlockStack>
        </Card>
      </Layout.Section>

      {/* System Health */}
      <Layout.Section variant="oneHalf">
        <Card>
          <BlockStack gap="500">
            <BlockStack gap="100">
              <Text variant="headingMd">System Health</Text>
              <Text variant="bodySm" tone="subdued">
                Current system status and performance
              </Text>
            </BlockStack>

            <BlockStack gap="400">
              {systemHealth.map((item, index) => (
                <InlineStack key={index} align="space-between">
                  <Text variant="bodyMd">{item.label}</Text>
                  <Badge tone={item.tone}>{item.status}</Badge>
                </InlineStack>
              ))}
            </BlockStack>
          </BlockStack>
        </Card>
      </Layout.Section>
    </Layout>
  );
}
