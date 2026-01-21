import { Page, Layout, EmptyState, Card } from "@shopify/polaris";
import { useNavigate } from "@remix-run/react";

export default function ComingSoonPage() {
  const navigate = useNavigate();

  return (
    <Page fullWidth>
      <Layout>
        <Layout.Section>
          <Card>
            <EmptyState
              heading="We are working on this feature"
              action={{
                content: "Go Back",
                onAction: () => navigate(-1), // Go back to previous page
              }}
              secondaryAction={{
                content: "Back to Dashboard",
                url: "/app",
              }}
              image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
            >
              <p>
                This page is currently under construction. We are working hard to
                bring this feature to you soon. Please check back later!
              </p>
            </EmptyState>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}