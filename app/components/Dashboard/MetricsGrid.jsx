import {
  Card,
  Text,
  Grid,
  Badge,
  Icon,
  BlockStack,
  InlineStack,
  Button,
} from '@shopify/polaris';

function MetricCard({ metric }) {
  return (
    <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }}>
      <Card>
        <BlockStack gap="400">
          <div style={{display:'flex',justifyContent:'space-between'}}  >
              <Text variant="bodySm" fontWeight="medium">
              {metric.label}
            </Text>
           <Button variant='monochromePlain' icon={metric.icon}></Button>
           
           
          </div>

          <BlockStack gap="200">
            <Text variant="headingXl" as="h2">
              {metric.value}
            </Text>

            <InlineStack gap="200" blockAlign="center">
              <Badge tone={metric.trend === 'up' ? 'info' : undefined}>
                {metric.change}
              </Badge>
              <Text variant="bodySm" tone="subdued">
                from last month
              </Text>
            </InlineStack>
          </BlockStack>
        </BlockStack>
      </Card>
    </Grid.Cell>
  );
}

export default function MetricsGrid({ metrics }) {
  return (
    <Grid>
      {metrics.map((metric, index) => (
        <MetricCard key={index} metric={metric} />
      ))}
    </Grid>
  );
}
