import { useEffect, useState } from 'react';
import {
  Page,
  BlockStack,
} from '@shopify/polaris';
import {
  CartIcon,
  PersonIcon,
  AdjustIcon,
  ChartVerticalIcon,
  DomainFilledIcon,
  ProductIcon,
  PriceListIcon,
  HomeIcon,
} from '@shopify/polaris-icons';
import { useAppBridge } from '@shopify/app-bridge-react';

import FrontendLinks from '../components/Dashboard/FrontendLinks';
import MetricsGrid from '../components/Dashboard/MetricsGrid';
import ActivityAndHealth from '../components/Dashboard/ActivityAndHealth';

export default function AdminDashboard() {
  const app = useAppBridge();
  const [shopDomain, setShopDomain] = useState(null);

  // Client-only: App Bridge config
  useEffect(() => {
    if (app?.config?.shop) {
      setShopDomain(app.config.shop);
    }
  }, [app]);

  // Prevent render until client data is available
  if (!shopDomain) {
    return null; // or Polaris SkeletonPage
  }

  // ---------------- Data ----------------

  const links = [
    { icon: HomeIcon, title: 'View Website', url: shopDomain },
    { icon: DomainFilledIcon, title: 'Shop', url: shopDomain },
    { icon: PriceListIcon, title: 'Price List', url: shopDomain },
    { icon: ProductIcon, title: 'Products', url: shopDomain },
  ];

  const metrics = [
    {
      label: 'Total Orders',
      value: '1,234',
      change: '+12%',
      trend: 'up',
      icon: CartIcon,
    },
    {
      label: 'Active Users',
      value: '856',
      change: '+8%',
      trend: 'up',
      icon: PersonIcon,
    },
    {
      label: 'Revenue',
      value: '$45,230',
      change: '+23%',
      trend: 'up',
      icon: AdjustIcon,
    },
    {
      label: 'Conversion Rate',
      value: '3.2%',
      change: '-2%',
      trend: 'down',
      icon: ChartVerticalIcon,
    },
  ];

  const recentActivity = [
    {
      title: 'New order received',
      subtitle: 'Order #ORD-20241201-0001',
      time: '2 min ago',
      dotColor: '#2C6E49',
    },
    {
      title: 'Production stage updated',
      subtitle: 'Kitchen set moved to painting',
      time: '15 min ago',
      dotColor: '#005BD3',
    },
    {
      title: 'Quote request submitted',
      subtitle: 'Customer: John Smith',
      time: '1 hour ago',
      dotColor: '#B35F00',
    },
  ];

  const systemHealth = [
    { label: 'Database', status: 'Healthy', tone: 'success' },
    { label: 'Payment Processing', status: 'Active', tone: 'success' },
    { label: 'Email Service', status: 'Operational', tone: 'success' },
    { label: 'File Storage', status: '90% Used', tone: undefined },
  ];

  // ---------------- Render ----------------

  return (
    <Page
      title="Admin Dashboard"
      subtitle="Welcome back! Here's what's happening with your business today."
      fullWidth
    >
      <BlockStack gap="500">
        <FrontendLinks links={links} />
        <MetricsGrid metrics={metrics} />
        <ActivityAndHealth
          recentActivity={recentActivity}
          systemHealth={systemHealth}
        />
      </BlockStack>
    </Page>
  );
}
