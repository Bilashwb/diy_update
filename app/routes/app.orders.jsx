import { json } from "@remix-run/node";
import { useLoaderData, useNavigate } from "@remix-run/react";
import { Page, Layout, Card, Frame } from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

// Import the table component
import {OrderTable} from '../components/Order/OrderTable'

// ---------------------------------------------
// LOADER
// ---------------------------------------------
export const loader = async ({ request }) => {
  await authenticate.admin(request);
  
  // Fetch orders sorted by newest first
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: {
        // Optionally include items count if you want to display it
        items: {
            select: { id: true }
        }
    }
  });

  return json({ orders });
};

// ---------------------------------------------
// COMPONENT
// ---------------------------------------------
export default function OrdersPage() {
  const { orders } = useLoaderData();
  const navigate = useNavigate();

  // Handle row click or view action
  const handleViewOrder = (id) => {
    navigate(`/app/orderinfo/${id}`);
  };

  return (
    <Frame>
      <Page
        title="Orders"
        fullWidth
         backAction={{ url: "/app/operations" }}
        // Optional: Add a primary action if you support manual order creation
        // primaryAction={{ content: "Create Order", onAction: () => navigate("/app/orders/new") }}
      >
        <Layout>
          <Layout.Section>
            <Card padding="0">
              <OrderTable 
                orders={orders} 
                onView={handleViewOrder} 
              />
            </Card>
          </Layout.Section>
        </Layout>
      </Page>
    </Frame>
  );
}