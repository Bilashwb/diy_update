import { json } from "@remix-run/node";
import prisma from "../db.server";
import fs from "fs";
import path from "path";

/* --------------------------------
   LOADER: GET ALL DOCUMENTS //api/document
--------------------------------- */
export const loader = async ({ request }) => {
  try {
    const url = new URL(request.url);
    const quotationId = url.searchParams.get("quotation_id");

    if (!quotationId) {
      return json({
        status: "error",
        error: "quotation_id is required",
      });
    }

    const documents = await prisma.clientDocuments.findMany({
      where: {
        quotation_id: parseInt(quotationId),
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return json({
      status: "success",
      documents,
    });
  } catch (error) {
    console.error("ClientDocuments loader error:", error);

    return json({
      status: "error",
      error: error.message,
    });
  }
};

/* --------------------------------
   ACTION: CREATE / UPDATE
--------------------------------- */
export const action = async ({ request }) => {
  try {
    const formData = await request.formData();
    const actionType = formData.get("action");

    // -----------------------------
    // CREATE DOCUMENT
    // -----------------------------
    if (actionType === "create") {
      const quotationId = formData.get("quotation_id");
      const customerEmail = formData.get("customer_email");
      const file = formData.get("file");

      if (!quotationId || !customerEmail) {
        return json({
          status: "error",
          error: "Missing required fields",
        });
      }

      let attachmentUrl = null;
      let fileName = null;

      if (file && file.size > 0) {
        const uploadsPath = path.resolve("./public/uploads/documents");

        if (!fs.existsSync(uploadsPath)) {
          fs.mkdirSync(uploadsPath, { recursive: true });
        }

        const timestamp = Date.now();
        fileName = `quote-${quotationId}-${timestamp}-${file.name}`;
        const filePath = path.join(uploadsPath, fileName);

        const buffer = Buffer.from(await file.arrayBuffer());
        fs.writeFileSync(filePath, buffer);

        attachmentUrl = `/uploads/documents/${fileName}`;
      }

      const document = await prisma.clientDocuments.create({
        data: {
          quotation_id: parseInt(quotationId),
          customer_email: customerEmail,
          attachment: attachmentUrl,
          file_name: fileName,
          status: 0,
        },
      });

      return json({
        status: "success",
        document,
      });
    }

    // -----------------------------
    // UPDATE STATUS
    // -----------------------------
    if (actionType === "updateStatus") {
      const documentId = formData.get("document_id");
      const status = formData.get("status");

      if (!documentId || status === null) {
        return json({
          status: "error",
          error: "Missing document_id or status",
        });
      }

      const updated = await prisma.clientDocuments.update({
        where: {
          id: parseInt(documentId),
        },
        data: {
          status: parseInt(status),
        },
      });

      return json({
        status: "success",
        document: updated,
      });
    }

    return json({
      status: "error",
      error: "Invalid action",
    });
  } catch (error) {
    console.error("ClientDocuments action error:", error);

    return json({
      status: "error",
      error: error.message,
    });
  }
};
