import {
  Card,
  Text,
  Grid,
  Box,
  BlockStack,
  InlineStack,
  Button,
} from '@shopify/polaris';

export default function FrontendLinks({ links }) {
  return (
  
      <Card>
        <div style={{paddingBottom:'1%'}}>
      <BlockStack gap="500">
        <Text variant="headingMd">Frontend Links</Text>

        <Grid>
          {links.map((link, index) => (
            <Grid.Cell
              key={index}
              columnSpan={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }}
            >
              <Box>
                <InlineStack align="space-between">
                  <Button
                    variant="monochromePlain"
                    icon={link.icon}
                    url={`https://${link.url}`}
                    target="_blank"
                  >
                    {link.title}
                  </Button>
                </InlineStack>
              </Box>
            </Grid.Cell>
          ))}
        </Grid>
      </BlockStack>
        </div>
    </Card>

  );
}
