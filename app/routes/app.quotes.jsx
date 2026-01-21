import { useEffect, useState, useMemo } from "react";
import { useLoaderData } from "@remix-run/react";
import {
  Page,
  Layout,
  Text,
  Card,
  InlineError,
  Spinner,
  InlineGrid,
  Button,
  BlockStack,
} from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import { PlusIcon,PriceListFilledIcon,OrderDraftIcon,CheckCircleIcon,SportsIcon } from "@shopify/polaris-icons";
import QuoteTable from "../components/Quotes/QuoteTable";
import db from "../db.server";
export const loader = async ({ request }) => {
  try {
    const { session } = await authenticate.admin(request);
    let quotes=await db.quotations.findMany();
    return {
      status: "success",
      data: quotes,
    };
  } catch (error) {
    return {
      status: "error",
      msg: error.toString(),
    };
  }
};

export default function Dashboard() {
  const { status, msg, data } = useLoaderData();

  const [loading, setLoading] = useState(false);
  const [quotes, setQuotes] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (status === "success") {
      setQuotes(data);
    } else {
      setError(msg);
    }
  }, [status, data, msg]);

  const stats = useMemo(() => {
    const totalQuotes = quotes.length;
    const pending = quotes.filter(q => q.status === "Pending").length;
    const approved = quotes.filter(q => q.status === "Approved").length;
    const totalValue = quotes.reduce(
      (sum, q) => sum + Number(q.total || 0),
      0
    );

    return [
      {

        icon:SportsIcon,
        title: "Total Quotes",
        count: totalQuotes,
      },
      {
        icon:OrderDraftIcon,
        title: "Pending",
        count: pending,
      },
      {
        icon:CheckCircleIcon,
        title: "Approved",
        count: approved,
      },
      {
        icon:PriceListFilledIcon,
        title: "Total Value",
        count: totalValue.toLocaleString(undefined, {
          style: "currency",
          currency: "USD",
        }),
      },
    ];
  }, [quotes]);

  if (loading) {
    return (
      <Page fullWidth>
        <Layout>
          <Layout.Section>
            <Card>
              <Spinner />
            </Card>
          </Layout.Section>
        </Layout>
      </Page>
    );
  }

  if (error) {
    return (
      <Page  title="Internal Server Error" fullWidth>
        <Layout>
          <Layout.Section>
            <Card roundedAbove="lg">
              <InlineError message={error} />
            </Card>
          </Layout.Section>
        </Layout>
      </Page>
    );
  }

  return (
    <Page
      fullWidth
      title="Sales Quotes"
      subtitle="Manage customer quotes and approvals"
      primaryAction={{
        content: "Create Quote",
        icon: PlusIcon,
        url: "/app/new_quote",
      }}
    >
      <Layout>
        <Layout.Section>
          <Card>
            <InlineGrid columns={4} gap="300">
              {stats.map((s, i) => (
                <Card key={i}>
                  <BlockStack gap={"300"}>
                    <div style={{display:'flex',justifyContent:'space-between'}}>
                    <Text fontWeight="bold">{s.title}</Text>
                    <Button  icon={s.icon} variant="monochromePlain"></Button>
                  </div>
                  <Text variant="headingXl">{s.count}</Text>
                  </BlockStack>
                </Card>
              ))}
            </InlineGrid>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <QuoteTable quotes={quotes} />
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
