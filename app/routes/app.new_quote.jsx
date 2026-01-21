import { useEffect, useState, useCallback, useMemo } from "react";
import {
  useActionData,
  useLoaderData,
  useSubmit,
  useFetcher,
} from "@remix-run/react";
import { redirect} from '@remix-run/node'
import db from "../db.server";
import {
  Page,
  Layout,
  Text,
  Card,
  Button,
  BlockStack,
  InlineError,
  Spinner,
  FormLayout,
  TextField,
  Select,
  InlineStack,
  Box,
  Autocomplete,
  Tag
} from "@shopify/polaris";
import {
  PersonIcon,
  SaveIcon,
  SendIcon,
  UndoIcon
} from "@shopify/polaris-icons";
import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";

/* -------------------- DEBOUNCE HOOK -------------------- */
function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
const calculateExpiry = (validityDays) => {
  const date = new Date(); // current date
  date.setDate(date.getDate() + Number(validityDays));
  return date; // return Date object for DateTime column
};

/* -------------------- LOADER -------------------- */
export const loader = async ({ request }) => {
  try {
    const { admin } = await authenticate.admin(request);
    const url = new URL(request.url);
    const q = url.searchParams.get("q");

    let queryFilter = null;
    if (q) {
      const term = q.trim().toLowerCase();
      queryFilter = `name:*${term}* OR email:*${term}*`;
    }

    const response = await admin.graphql(
      `
      query GetCustomers($first: Int!, $query: String) {
        customers(first: $first, query: $query) {
          edges {
            node {
              id
              firstName
              lastName
              email
              phone
              defaultAddress {
                company
              }
            }
          }
        }
      }
    `,
      {
        variables: {
          first: 20,
          query: queryFilter
        }
      }
    );

    const json = await response.json();

    const customers =
      json.data?.customers?.edges.map(({ node }) => ({
        id: node.id,
        name: [node.firstName, node.lastName].filter(Boolean).join(" "),
        email: node.email ?? "",
        phone: node.phone ?? "",
        company: node.defaultAddress?.company ?? ""
      })) ?? [];

    return { customers };
  } catch (error) {
    return { customers: [], error: error.message };
  }
};

/* -------------------- ACTION -------------------- */
export const action = async ({ request }) => {
  try {
    const formData = await request.formData();
    const data = JSON.parse(formData.get("data"));

    const {
      name,
      email,
      phone,
      company,
      abn,
      notes,
      validity,
      customerId,
      action: actionType
    } = data;

    const isSend = actionType === "send";

    const quote = await db.quotations.create({
      data: {
        name,
        email,
        phone: phone || null,
        company: company || null,
        abn: abn || null,
        note: notes || null,
      expire_date: calculateExpiry(validity),
        shopify_customer_id: customerId,
        validity: Number(validity),
        status: isSend ? 1 : 0,
        email_send: isSend ? new Date() : null
      }
    });
return redirect('/app/quote/'+quote.id);
    // return {
    //   status: "success",
    //   quoteId: quote.id,
    //   message: isSend
    //     ? "Quote created and sent"
    //     : "Quote saved as draft"
    // };
  } catch (error) {
    console.error(error);
    return {
      status: "error",
      error: "Failed to save quote"
    };
  }
};


/* -------------------- COMPONENT -------------------- */
export default function CreateQuote() {
  const shopify = useAppBridge();
  const { customers: initialCustomers = [] } = useLoaderData();
  const actionData = useActionData();
  const submit = useSubmit();
  const fetcher = useFetcher();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
 const [fieldErrors, setFieldErrors] = useState({});

  /* -------- Form State -------- */
  const [formState, setFormState] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    abn: "",
    notes: "",
    validity: "30"
  });

  const handleFormChange = useCallback((value, id) => {
    setFormState(prev => ({ ...prev, [id]: value }));
  }, []);
const validateForm = useCallback(() => {
  const errors = {};

  if (!formState.name.trim()) {
    errors.name = "Name is required";
  }

  if (!formState.email.trim()) {
    errors.email = "Email is required";
  } else if (!/^\S+@\S+\.\S+$/.test(formState.email)) {
    errors.email = "Enter a valid email address";
  }

  return errors;
}, [formState]);


  /* -------- Autocomplete State -------- */
  const [inputValue, setInputValue] = useState("");
  const [selected, setSelected] = useState([]);

  const debouncedInput = useDebounce(inputValue, 400);

  const activeCustomers =
    fetcher.state === "idle" && fetcher.data?.customers
      ? fetcher.data.customers
      : initialCustomers;

  const customerOptions = useMemo(() => {
    if (!activeCustomers.length && debouncedInput) {
      return [{ value: "none", label: "No customers found" }];
    }

    return activeCustomers.map(c => ({
      value: c.id,
      label: c.name ? `${c.name} (${c.email})` : c.email
    }));
  }, [activeCustomers, debouncedInput]);

  useEffect(() => {
    if (!debouncedInput || debouncedInput.length < 2) return;
    if (selected.length > 0) return;

    fetcher.load(`?q=${encodeURIComponent(debouncedInput)}`);
  }, [debouncedInput, fetcher, selected]);

  const updateText = useCallback(value => {
    setInputValue(value);
    if (value === "") setSelected([]);
  }, []);

  const handleSelectCustomer = useCallback(
    ids => {
      const id = ids[0];
      if (id === "none") return;

      setSelected(ids);

      const customer = activeCustomers.find(c => c.id === id);
      if (!customer) return;

      setInputValue(customer.name);

      setFormState(prev => ({
        ...prev,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        company: customer.company
      }));
    },
    [activeCustomers]
  );

  const removeCustomer = useCallback(() => {
    setSelected([]);
    setInputValue("");
  }, []);

  useEffect(() => {
    if (!actionData) return;

    setLoading(false);

    if (actionData.status !== "success") {
       setError(actionData.error);
    } 
  }, [actionData, shopify]);

const handleAction = useCallback(
  actionType => {
    const errors = validateForm();
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    const payload = {
      ...formState,
      action: actionType,
      customerId: selected.length > 0 ? selected[0] : null
    };

    console.log("Quote payload:", payload);

  setLoading(true);
      submit(
        { data: JSON.stringify(payload) },
        { method: "POST" }
      );
  },
  [formState, selected, submit, validateForm]
);


  const validityOptions = [
    { label: "7 days", value: "7" },
    { label: "14 days", value: "14" },
    { label: "30 days", value: "30" },
    { label: "60 days", value: "60" },
    { label: "90 days", value: "90" }
  ];

  if (loading) {
    return (
      <Page fullWidth>
        <Layout>
          <Layout.Section>
            <Card>
              <Box padding="400" align="center">
                <Spinner size="large" />
              </Box>
            </Card>
          </Layout.Section>
        </Layout>
      </Page>
    );
  }

  if (error) {
    return (
      <Page title="Error">
        <InlineError message={error} />
      </Page>
    );
  }

  return (
    <Page fullWidth title="Create New Quote" backAction={{ url: "/app/quotes" }}>
      <Layout>
        <Layout.Section variant="oneHalf">
          <Card>
            <BlockStack gap="400">
              <InlineStack gap="200" blockAlign="center">
                <Button variant="monochromePlain" icon={PersonIcon} />
                <Text as="h2" variant="headingMd">Customer Details</Text>
              </InlineStack>

              <Autocomplete
                options={customerOptions}
                selected={selected}
                onSelect={handleSelectCustomer}
                loading={fetcher.state === "loading"}
                textField={
                  <Autocomplete.TextField
                    label="Search customer"
                    value={inputValue}
                    onChange={updateText}
                    placeholder="Type to search customers"
                    autoComplete="off"
                    clearButton
                    onClearButtonClick={removeCustomer}
                  />
                }
              />

              {selected.length > 0 && (
                <Tag onRemove={removeCustomer}>
                  {customerOptions.find(o => o.value === selected[0])?.label}
                </Tag>
              )}

              <FormLayout>
                <FormLayout.Group>
                  <TextField requiredIndicator error={fieldErrors.name} label="Name" value={formState.name} onChange={v => handleFormChange(v, "name")} />
                  <TextField requiredIndicator error={fieldErrors.email} label="Email" value={formState.email} onChange={v => handleFormChange(v, "email")} />
                </FormLayout.Group>
                <FormLayout.Group>
                  <TextField label="Phone" value={formState.phone} onChange={v => handleFormChange(v, "phone")} />
                  <TextField label="Company" value={formState.company} onChange={v => handleFormChange(v, "company")} />
                </FormLayout.Group>
                <TextField label="ABN" value={formState.abn} onChange={v => handleFormChange(v, "abn")} />
              </FormLayout>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section variant="oneThird">
          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingMd">Quote Settings</Text>
              <TextField label="Internal Notes" multiline={4} value={formState.notes} onChange={v => handleFormChange(v, "notes")} />
              <Select label="Valid for (days)" options={validityOptions} value={formState.validity} onChange={v => handleFormChange(v, "validity")} />
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Box paddingBlockStart="400">
            <InlineStack align="space-between">
             
              <InlineStack gap="300">
                <Button variant="primary" icon={SendIcon} onClick={() => handleAction("send")}>
                  Create & Send
                </Button>
                <Button icon={SaveIcon}  onClick={() => handleAction("draft")}>Save as Draft</Button>
                
              </InlineStack>
               <Button tone="critical" variant="primary" icon={UndoIcon} url="/app/quotes">Cancel</Button>
            </InlineStack>
          </Box>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
