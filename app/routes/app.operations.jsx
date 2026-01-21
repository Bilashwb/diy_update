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
    LocationFilledIcon,
    BookIcon,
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




export default function Operations() {
    try {

        const [loading, setLoading] = useState(false)
        const submit = useSubmit();
        const [error, setError] = useState(null);

        const quickLinks = [{
            icon: OrderIcon,
            title: "Order Management",
            subtitle: "View & Create New Order",
            url: "/app/orders"
        },
        {
            icon: NoteIcon,
            title: "Document Approval",
            subtitle: "Manage door customization options",
            url: "/app/document"
        },
        {
            icon: ProductListIcon,
            title: "Production",
            subtitle: "Manage production workflow and track progress",
            url: "/app/production"
        },
        {
            icon: LocationFilledIcon,
            title: "Depot Locations",
            subtitle: "Manage pickup depot locations for customer bookings",
            url: "/app/depots"
        },
        {
            icon: BookIcon,
            title: "Bookings Management",
            subtitle: "Manage delivery and pickup bookings",
            url: "/app/bookings"
        },
        ];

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
                    title="Operations"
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









