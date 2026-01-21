import { useState } from "react";
import {  useSubmit } from "@remix-run/react";
import {
    Page,
    Layout,
    Text,
    Card,
    BlockStack,
    InlineError,
    Spinner,
    InlineGrid,
    InlineStack,
    Icon,
    Link,
} from "@shopify/polaris";
import { authenticate } from "../shopify.server";

import {
    SettingsIcon, 
    OrderIcon,
    NoteIcon,
    ProductListIcon,
    ShippingLabelIcon,
    SandboxIcon,
    FolderIcon,
    ColorIcon,
    CartIcon,
    ChartVerticalFilledIcon,
    PointOfSaleIcon,
} from '@shopify/polaris-icons';


export const loader = async ({ request }) => {
    try {
        const { admin, session } = await authenticate.admin(request);
        return {
            status: "success",
            data: "Loader Data",
        }
    } catch (error) {
        return {
            status: "error",
            error: error.toString(),
        }
    }
};





export default function Configuration() {
    try {

        const [loading, setLoading] = useState(false)
        const submit = useSubmit();
        const [error, setError] = useState(null);
const quickLinks = [
      {
        icon: SandboxIcon,
        title: "Category",
        subtitle: "Manage all categories in one place",
        button: "Manage Category",
        url: "/app/category"
      },
       {
        icon: SettingsIcon,
        title: "Door Styles",
        subtitle: "Customize the look and feel of your cabinets with premium door styles ",
        button: "Manage Hinges",
        url: "/app/door_styles"
      },
         {
        icon: SettingsIcon,
        title: "Door Finish",
        subtitle: "Customize the look and feel of your cabinets with premium door styles ",
        button: "Manage Hinges",
        url: "/app/door_finish"
      },
        {
        icon: ColorIcon,
        title: "Door Colors",
        subtitle: "Bring your cabinets to life with a wide range of stylish color options",
        button: "Manage Hinges",
        url: "/app/door_colors"
      },
      {
        icon: PointOfSaleIcon,
        title: "Hardware Management",
        subtitle: "Manage hardware brands, types, and products for cabinet pricing",
        button: "Hardware Management",
        url: "/app/hardware"
      },
      {
        icon: FolderIcon,
        title: "Cabinet Management",
        subtitle: "Manage cabinet configurations, dimensions, parts, and hardware",
        button: "Cabinet Management",
        url: "/app/cabinets"
      },
      {
        icon: CartIcon,
        title: "Pricing Management",
        subtitle: "Pricing management controls, optimizes, and standardizes pricing strategies",
        button: "View Orders",
        url: "/app/pricing"
      },
      // {
      //   icon: PersonFilledIcon,
      //   title: "Configuration Migration",
      //   subtitle: "View customer accounts and activity",
      //   button: "View Customers",
      //   url: "/app/configuration_migration"
      // },
      // {
      //   icon: ChartVerticalFilledIcon,
      //   title: "Discounts",
      //   subtitle: "Sales reports and product performance",
      //   button: "View Analytics",
      //   url: "/app/analytics"
      // },
      {
        icon: ChartVerticalFilledIcon,
        title: "Users & Roles",
        subtitle: "Sales reports and product performance",
        button: "View Analytics",
        url: "/app/users_roles"
      }]
        if (loading) {
            return <Page fullWidth>
                <Layout>
                    <Layout.Section>
                        <Card>
                            <Spinner />
                        </Card>
                    </Layout.Section>
                </Layout>
            </Page>
        }
        else {
            if (error) {
                return (
                    <Page title="Internal Server Error" fullWidth>
                        <Layout>
                            <Layout.Section>
                                <Card roundedAbove="lg">
                                    <InlineError message={error} key={Math.random()}> </InlineError>
                                </Card>
                            </Layout.Section>
                        </Layout>
                    </Page>
                );
            }




            return (
                <Page fullWidth
                    title="Configuration"
                >

                    <Layout>
                        <Layout.Section>
                            <Card>
                                <BlockStack gap={"400"}>

                                    <InlineGrid columns={4} gap={"400"}>
                                        {
                                            quickLinks.map((q, i) => {
                                                return <Card key={i}>
                                                    <InlineStack gap={"800"}>
                                                        <div>
                                                            <Icon source={q.icon} />
                                                        </div>
                                                        <div>
                                                            <Text variant="headingMd">{q.title}</Text>

                                                        </div>
                                                        <Link url={q.url} monochrome removeUnderline>
                                                            <BlockStack gap={"200"}>

                                                                <Text>{q.subtitle}</Text>
                                                            </BlockStack>
                                                        </Link>
                                                    </InlineStack>
                                                </Card>
                                            })
                                        }

                                    </InlineGrid>
                                </BlockStack>
                            </Card>
                        </Layout.Section>
                    </Layout>

                </Page>
            );
        }
    } catch (err) {
        console.error(err)
        return (
            <Page title="Internal Server Error" fullWidth>
                <Layout>
                    <Layout.Section>
                        <Card roundedAbove="lg">
                            <InlineError message={err?.message || "Please Try Again Later"}> </InlineError>
                        </Card>
                    </Layout.Section>
                </Layout>
            </Page>
        )
    }
}









