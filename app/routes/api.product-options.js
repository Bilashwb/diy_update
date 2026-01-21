import { json } from "@remix-run/node";
import db from "../db.server"; // Adjust path to your prisma db instance

export const loader = async ({ request }) => {
  const url = new URL(request.url);
  const productId = url.searchParams.get("productId");

  if (!productId) {
    return json({ error: "Product ID required" }, { status: 400 });
  }

  const options = await db.productOption.findMany({
    where: { productId: parseInt(productId) },
    include: { values: true }, // Include the relation
    orderBy: { createdAt: "asc" },
  });

  return json(options);
};

export const action = async ({ request }) => {
  const method = request.method;
  const payload = await request.json();

  try {
    switch (method) {
      case "POST": {
        // CREATE
        const { values, ...data } = payload;
        
        // Ensure values are formatted for Prisma create
        const formattedValues = values?.map(v => ({
          label: v.label,
          price: parseFloat(v.price || 0)
        })) || [];

        const newOption = await db.productOption.create({
          data: {
            ...data,
            values: {
              create: formattedValues
            }
          },
          include: { values: true }
        });
        return json(newOption);
      }

      case "PUT": {
        // UPDATE
        const { id, values, ...data } = payload;

        const formattedValues = values?.map(v => ({
            label: v.label,
            price: parseFloat(v.price || 0)
        })) || [];

        // Transaction: Update parent, replace children (Delete all old values, add new ones)
        // This is the simplest way to handle list updates without complex ID tracking
        const updatedOption = await db.productOption.update({
          where: { id },
          data: {
            ...data,
            values: {
              deleteMany: {}, // Remove existing values
              create: formattedValues // Add new values
            }
          },
          include: { values: true }
        });
        return json(updatedOption);
      }

      case "DELETE": {
        // DELETE
        const { id } = payload;
        await db.productOption.delete({ where: { id } });
        return json({ success: true, id });
      }

      default:
        return json({ error: "Method not allowed" }, { status: 405 });
    }
  } catch (error) {
    console.error("API Error:", error);
    return json({ error: error.message }, { status: 500 });
  }
};