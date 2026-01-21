import { json } from "@remix-run/node";
import db from "../db.server"; // Adjust path to your prisma db instance

export const loader = async ({ request }) => {
  const url = new URL(request.url);
  const productId = url.searchParams.get("productId");

  if (!productId) {
    return json({ error: "Product ID required" }, { status: 400 });
  }

  const components = await db.productComponent.findMany({
    where: { product_id: parseInt(productId) },
    orderBy: { createdAt: "asc" },
  });

  return json(components);
};

export const action = async ({ request }) => {
  const method = request.method;
  const payload = await request.json();

  try {
    switch (method) {
      case "POST": {
        // CREATE
        // Map frontend "name" -> DB "title", "isDoor" -> "is_door", etc.
        const newComponent = await db.productComponent.create({
          data: {
            title: payload.name,
            quantity: parseFloat(payload.quantity || 0),
            formula: payload.formula,
            is_door: payload.isDoor,
            is_hardware: payload.isHardware,
            product_id: parseInt(payload.productId),
          },
        });
        return json(newComponent);
      }

      case "PUT": {
        // UPDATE
        const { id, ...data } = payload;
        const updatedComponent = await db.productComponent.update({
          where: { id: parseInt(id) },
          data: {
            title: data.name,
            quantity: parseFloat(data.quantity || 0),
            formula: data.formula,
            is_door: data.isDoor,
            is_hardware: data.isHardware,
            // product_id is usually not updated, but can be if needed
          },
        });
        return json(updatedComponent);
      }

      case "DELETE": {
        // DELETE
        const { id } = payload;
        await db.productComponent.delete({ 
            where: { id: parseInt(id) } 
        });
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