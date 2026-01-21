
import { json } from "@remix-run/node";
import prisma from "../db.server";

export const loader = async ({ request }) => {
    try {
        const url = new URL(request.url);
        const productId = url.searchParams.get("id");

        if (!productId) {
            return json({
                status: "error",
                error: "productId is required",
            });
        }

        const product = await prisma.product.findFirst({
            where: {
                id: parseInt(productId),
            },
            include: {
                // Door styles (many-to-many)
                doorStyles: {
                    include: {
                        doorStyle: {
                            include: {
                                colors: true,
                                finishes: true,
                            },
                        },
                    },
                },

                // Product components
                components: true,

                // Hardware requirements (abstract)
                hardwareRequirements: {
                    include: {
                        hardwareType: true,
                        options: {
                            include: {
                                brand: true,
                                hardwareProduct: {
                                    include: {
                                        brand: true,
                                        hardware_type: true,
                                    },
                                },
                            },
                        },
                    },
                },

                // Product options (hinge side, dropdowns, etc.)
                productOptions: {
                    include: {
                        values: true,
                    },
                },
            },
        });

        return json({
            status: "success",
            product,
        });
    } catch (error) {
        console.error("Messages loader error:", error);

        return json({
            status: "error",
            error: error.message,
        });
    }
};