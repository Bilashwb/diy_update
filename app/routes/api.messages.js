import { json } from "@remix-run/node";
import prisma from "../db.server";
import fs from "fs";
import path from "path";

/* --------------------------------
   LOADER: GET ALL MESSAGES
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

    const messages = await prisma.messages.findMany({
      where: {
        quotation_id: parseInt(quotationId),
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    return json({
      status: "success",
      messages,
    });
  } catch (error) {
    console.error("Messages loader error:", error);

    return json({
      status: "error",
      error: error.message,
    });
  }
};

/* --------------------------------
   ACTION: CREATE MESSAGE
--------------------------------- */
export const action = async ({ request }) => {
  try {
    const formData = await request.formData();

    const quotationId = formData.get("quotation_id");
    const message = formData.get("message");
    const sender = formData.get("sender"); // client | admin
    const file = formData.get("file");

    if (!quotationId || !message || !sender) {
      return json({
        status: "error",
        error: "Missing required fields",
      });
    }

    let attachmentUrl = null;

    // Handle attachment upload
    if (file && file.size > 0) {
      const uploadsPath = path.resolve("./public/uploads/messages");

      if (!fs.existsSync(uploadsPath)) {
        fs.mkdirSync(uploadsPath, { recursive: true });
      }

      const timestamp = Date.now();
      const fileName = `message-${quotationId}-${timestamp}-${file.name}`;
      const filePath = path.join(uploadsPath, fileName);

      const buffer = Buffer.from(await file.arrayBuffer());
      fs.writeFileSync(filePath, buffer);

      attachmentUrl = `/uploads/messages/${fileName}`;
    }

    const newMessage = await prisma.messages.create({
      data: {
        quotation_id: parseInt(quotationId),
        message,
        sender,
        attachment: attachmentUrl,
      },
    });

    return json({
      status: "success",
      message: newMessage,
    });
  } catch (error) {
    console.error("Messages action error:", error);

    return json({
      status: "error",
      error: error.message,
    });
  }
};
