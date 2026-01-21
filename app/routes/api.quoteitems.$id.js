import { json } from "@remix-run/node";
import prisma from "../db.server"; // Adjust your prisma import path

// --- LOADER: Handles GET requests (Fetching Items) ---
export const loader = async ({ params }) => {
  const quoteId = parseInt(params.id);
  if (isNaN(quoteId)) {
    throw new Response("Invalid Quote ID", { status: 400 });
  }

  const items = await prisma.quotationItem.findMany({
    where: { quotationId: quoteId },
    orderBy: { createdAt: "asc" },
  });

  return json({ items });
};

// --- ACTION: Handles POST, PUT, DELETE requests ---
export const action = async ({ request, params }) => {

  const quoteId = parseInt(params.id);
  const formData = await request.json(); // Using JSON fetch from the component
  const { method } = request; // GET, POST, PUT, DELETE

  if (isNaN(quoteId)) {
    return json({ error: "Invalid Quote ID" }, { status: 400 });
  }

  try {
    // 1. CREATE (POST)
    if (method === "POST") {
      const newItem = await prisma.quotationItem.create({
        data: {
          quotationId: quoteId,
          productId: parseInt(formData.productId),
          productName: formData.productName,
          doorStyleId: formData.doorStyleId ? parseInt(formData.doorStyleId) : null,
          doorStyleName: formData.doorStyleName,
          colorId: formData.colorId ? parseInt(formData.colorId) : null,
          colorName: formData.colorName,
          finishId: formData.finishId ? parseInt(formData.finishId) : null,
          finishName: formData.finishName,
          dimensions: formData.dimensions, // Prisma handles JSON automatically
          quantity: parseInt(formData.quantity),
          unitPrice: parseFloat(formData.unitPrice),
          totalPrice: parseFloat(formData.totalPrice),
        },
      });
      return json({ success: true, item: newItem });
    }

    // 2. UPDATE (PUT)
    if (method === "PUT") {
      const { id, ...data } = formData;
      if (!id) return json({ error: "Item ID required" }, { status: 400 });

      const updatedItem = await prisma.quotationItem.update({
        where: { id: parseInt(id) },
        data: {
          productId: parseInt(data.productId),
          productName: data.productName,
          doorStyleId: data.doorStyleId ? parseInt(data.doorStyleId) : null,
          doorStyleName: data.doorStyleName,
          colorId: data.colorId ? parseInt(data.colorId) : null,
          colorName: data.colorName,
          finishId: data.finishId ? parseInt(data.finishId) : null,
          finishName: data.finishName,
          dimensions: data.dimensions,
          quantity: parseInt(data.quantity),
          unitPrice: parseFloat(data.unitPrice),
          totalPrice: parseFloat(data.totalPrice),
        },
      });
      return json({ success: true, item: updatedItem });
    }

    // 3. DELETE
    if (method === "DELETE") {
      const { itemId } = formData;
      await prisma.quotationItem.delete({
        where: { id: parseInt(itemId) },
      });
      return json({ success: true });
    }

    return json({ error: "Method not allowed" }, { status: 405 });
  } catch (error) {
    console.error("Action Error:", error);
    return json({ error: "Server Error", details: error.message }, { status: 500 });
  }
};