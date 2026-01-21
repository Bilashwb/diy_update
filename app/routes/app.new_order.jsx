import { useEffect, useState, useCallback } from "react";
import { useActionData, useLoaderData, useSubmit } from "@remix-run/react";
import {
  Page,
  Layout,
  Text,
  Card,
  Button,
  BlockStack,
  InlineError,
  Spinner,
} from "@shopify/polaris";
import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";




export const loader = async ({ request }) => {
  try {
    const { admin, session } = await authenticate.admin(request);
    const { shop } = session;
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




export const action = async ({ request }) => {
  try {
    const { admin, session } = await authenticate.admin(request);
    const { shop } = session;
    const data = { ...Object.fromEntries(await request.formData()) };
    console.log(data.data)
    // throw new Error("New Error From Loader")
    return {
      status: "success",
      data: "Action Data " + data.data,
    }
  } catch (error) {
    return {
      status: "error",
      error: error.toString(),
    }
  }
};




export default function CreateOrder() {
  try {
    const shopify = useAppBridge();
    const loaderData = useLoaderData();
    const actionData = useActionData();
    const [loading, setLoading] = useState(false)
    const submit = useSubmit();
    const [data, setData] = useState();
    const [error, setError] = useState(null);




    useEffect(() => {
      setLoading(true)
      {
        if (loaderData.status == "success") {
          setData(loaderData.data);
          setError(null);
        }
        else {
          setError(loaderData.error);
          setData(null);
        }
        setLoading(false)
      }
    }, []);




    useEffect(() => {
      if (actionData) {
        if (actionData.status == "success") {
          setData(actionData.data);
          setLoading(false)
          setError(null);
        }
        else {
          setLoading(false)
          setError(actionData.error);
          setData(null);
        }
      }
    }, [actionData]);








    const handleSubmit = useCallback(() => {
      setLoading(true)
      submit({ data: (Math.random() * 1000000).toFixed() }, { method: "POST" })
    })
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
          title="Create Order"
          backAction={{
            url: "/app/orders",


            content: "Back", accessibilityLabel: "Back To Page"
          }}>
          <BlockStack gap="500">
            <Layout>
              <Layout.Section>
                <Card>
                  <BlockStack gap="500">
                    <BlockStack gap="200">
                      <Text as="h2" variant="headingMd">
                        Demo Page {data}🎉


                      </Text>
                      <Button loading={loading} disabled={loading} onClick={handleSubmit}>Send Request</Button>
                    </BlockStack>
                  </BlockStack>
                </Card>
              </Layout.Section>
            </Layout>
          </BlockStack>
        </Page>
      );
    }
  } catch (err) {
    console.error(err)
    return (
      <Page    backAction={{
            url: "/app/orders",


            content: "Back", accessibilityLabel: "Back To Page"
          }} title="Internal Server Error" fullWidth>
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









