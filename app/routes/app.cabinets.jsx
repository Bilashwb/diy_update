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
  IndexTable,
  Badge,
  InlineStack,
  EmptyState,
  useIndexResourceState
} from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import {
  PlusIcon,
} from "@shopify/polaris-icons";
import CabinetTable from "../components/Cabinet/CabinetTable";
import prisma from "../db.server";
// --- 1. Loader (Simulating DB Call) ---
export const loader = async ({ request }) => {
  try {
    const { session } = await authenticate.admin(request);

    const cabinets = await prisma.product.findMany({
      include: {
        room: true,          // Category (room)
        category: true,      // SubCategory (as category)
        sub_category: true,  // SubCategory (as subcategory)
      },
    });


    return {
      status: "success",
      data: cabinets,
    };
  } catch (error) {
    return {
      status: "error",
      msg: error.toString(),
    };
  }
};



// --- 3. Main Page Component ---
export default function CabinetsPage() {
  const { status, msg, data } = useLoaderData();

  const [loading, setLoading] = useState(false);
  const [cabinets, setCabinets] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (status === "success") {
      setCabinets(data);
      console.log(data.slice(8, 11))
    } else {
      setError(msg);
    }
  }, [status, data, msg]);


  if (loading) {
    return (
      <Page fullWidth>
        <Layout>
          <Layout.Section>
            <Card>
              <div style={{ display: 'flex', justifyContent: 'center', padding: '20px' }}>
                <Spinner size="large" />
              </div>
            </Card>
          </Layout.Section>
        </Layout>
      </Page>
    );
  }

  if (error) {
    return (
      <Page backAction={{
        url: "/app/configuration"
      }} title="Error" fullWidth>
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
      title="Cabinet Management"
      backAction={{
        url: "/app/configuration"
      }}
      subtitle="Manage cabinet configurations, dimensions, parts, and hardware"
      primaryAction={{
        content: "Create Cabinet",
        icon: PlusIcon,
        url: "/app/new_cabinet",
      }}
    >
      <Layout>
        <Layout.Section>
          <Card padding="0">
            <CabinetTable cabinets={cabinets} />
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}