import { json } from "@remix-run/node";
import db from "../db.server"; // Adjust path to your prisma db instance

// --- LOADER: Fetch existing requirements ---
export const loader = async ({ request }) => {
  const url = new URL(request.url);
  const productId = url.searchParams.get("productId");

  if (!productId) {
    return json({ error: "Product ID required" }, { status: 400 });
  }

  const requirements = await db.hardwareRequirement.findMany({
    where: { productId: parseInt(productId) },
    include: {
      options: true, // Include the nested brand/product choices
    },
    orderBy: { createdAt: "asc" },
  });

  return json(requirements);
};

// --- ACTION: Save (Sync) the list ---
export const action = async ({ request }) => {
  const method = request.method;

  if (method !== "POST") {
    return json({ error: "Method not allowed" }, { status: 405 });
  }

  const payload = await request.json();
  const { productId, requirements } = payload;

  if (!productId) {
    return json({ error: "Product ID is missing" }, { status: 400 });
  }

  try {
    // We use a Transaction to ensure data integrity.
    // Strategy: Delete all existing requirements for this product and re-create them.
    // This handles updates, deletions, and additions in one go.
    
    await db.$transaction(async (tx) => {
      // 1. Delete existing records (Cascading delete will remove related Options)
      await tx.hardwareRequirement.deleteMany({
        where: { productId: parseInt(productId) },
      });

      // 2. Create new records based on the incoming list
      for (const req of requirements) {
        // Skip invalid entries
        if (!req.htypeId) continue;

        // Prepare nested options
        const validOptions = req.brandOptions
          .filter((opt) => opt.brandId && opt.productId) // Only save complete options
          .map((opt) => ({
            brandId: parseInt(opt.brandId),
            hardwareProductId: parseInt(opt.productId),
          }));

        await tx.hardwareRequirement.create({
          data: {
            productId: parseInt(productId),
            hardwareTypeId: parseInt(req.htypeId),
            calcMethod: req.method,
            quantity: parseFloat(req.quantity || 0),
            notes: req.notes,
            // Create nested relations
            options: {
              create: validOptions,
            },
          },
        });
      }
    });

    return json({ success: true });
  } catch (error) {
    console.error("API Error:", error);
    return json({ error: "Failed to save hardware requirements" }, { status: 500 });
  }
};