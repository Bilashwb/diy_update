-- CreateEnum
CREATE TYPE "public"."MessageSender" AS ENUM ('client', 'admin');

-- CreateEnum
CREATE TYPE "public"."OrderStatus" AS ENUM ('PENDING', 'CONFIRMED', 'PROCESSING', 'PRODUCTION', 'READY_FOR_DISPATCH', 'DISPATCHED', 'DELIVERED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "public"."PaymentStatus" AS ENUM ('UNPAID', 'PARTIAL', 'PAID', 'REFUNDED');

-- CreateEnum
CREATE TYPE "public"."ProductionStatus" AS ENUM ('NOT_STARTED', 'AWAITING_APPROVAL', 'APPROVED', 'CUTTING', 'ASSEMBLY', 'FINISHING', 'QUALITY_CHECK', 'COMPLETED');

-- CreateTable
CREATE TABLE "public"."Session" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "scope" TEXT,
    "expires" TIMESTAMP(3),
    "accessToken" TEXT NOT NULL,
    "userId" BIGINT,
    "firstName" TEXT,
    "lastName" TEXT,
    "email" TEXT,
    "accountOwner" BOOLEAN NOT NULL DEFAULT false,
    "locale" TEXT,
    "collaborator" BOOLEAN DEFAULT false,
    "emailVerified" BOOLEAN DEFAULT false,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Quotations" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "company" TEXT,
    "shopify_order_id" TEXT,
    "abn" TEXT,
    "note" TEXT,
    "shopify_customer_id" TEXT,
    "validity" INTEGER NOT NULL,
    "status" INTEGER NOT NULL DEFAULT 0,
    "email_send" TIMESTAMP(3),
    "expire_date" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Quotations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Messages" (
    "id" SERIAL NOT NULL,
    "quotation_id" INTEGER NOT NULL,
    "message" TEXT NOT NULL,
    "sender" "public"."MessageSender" NOT NULL,
    "attachment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ClientDocuments" (
    "id" SERIAL NOT NULL,
    "customer_email" TEXT NOT NULL,
    "attachment" TEXT,
    "quotation_id" INTEGER,
    "file_name" TEXT,
    "status" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClientDocuments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."DoorStyle" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price" DOUBLE PRECISION,
    "thickness" INTEGER NOT NULL DEFAULT 0,
    "weight" DOUBLE PRECISION,
    "image" TEXT,
    "status" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "DoorStyle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."DoorColor" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "hexcode" TEXT,
    "supplierCode" TEXT,
    "brandName" TEXT,
    "description" TEXT,
    "surcharge" DOUBLE PRECISION,
    "status" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "DoorColor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."DoorFinishes" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "price" DOUBLE PRECISION,
    "finish" TEXT,
    "status" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "DoorFinishes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."HardwareBrands" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "url" TEXT,
    "status" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "HardwareBrands_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."HardwareCategory" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "HardwareCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."HardwareTypes" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "categoryId" INTEGER,

    CONSTRAINT "HardwareTypes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."HardwareProducts" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "brandId" INTEGER NOT NULL,
    "htypeId" INTEGER,
    "description" TEXT,
    "model_number" TEXT,
    "price" DOUBLE PRECISION,
    "markup" DOUBLE PRECISION,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "weight" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "HardwareProducts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AssemblingCostTypes" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price" DOUBLE PRECISION,
    "status" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "AssemblingCostTypes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."User" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "roleId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Role" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "permissions" TEXT NOT NULL DEFAULT '[]',

    CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Category" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "image" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."SubCategory" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "image" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "category_id" INTEGER NOT NULL,
    "parent_id" INTEGER,

    CONSTRAINT "SubCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Pricing" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "slug" TEXT NOT NULL,
    "label" TEXT,
    "value" DOUBLE PRECISION,
    "note" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pricing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Product" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "price" DOUBLE PRECISION,
    "status" TEXT NOT NULL,
    "shopify_product_id" TEXT,
    "roomId" INTEGER,
    "category_id" INTEGER,
    "subcategory_id" INTEGER,
    "cabinetType" TEXT NOT NULL,
    "dimension" JSONB,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "assembly" BOOLEAN NOT NULL DEFAULT false,
    "carcass_charge" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "complete_assembly_charge" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "door_quantity" INTEGER NOT NULL DEFAULT 1,
    "drawer_quantity" INTEGER NOT NULL DEFAULT 1,
    "cabinet_quantity" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ProductDoorStyle" (
    "id" SERIAL NOT NULL,
    "productId" INTEGER NOT NULL,
    "doorStyleId" INTEGER NOT NULL,
    "image" TEXT,

    CONSTRAINT "ProductDoorStyle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ProductComponent" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "quantity" DOUBLE PRECISION,
    "formula" TEXT,
    "product_id" INTEGER NOT NULL,
    "is_door" BOOLEAN NOT NULL DEFAULT false,
    "is_hardware" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductComponent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."HardwareRequirement" (
    "id" SERIAL NOT NULL,
    "productId" INTEGER NOT NULL,
    "hardwareTypeId" INTEGER NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "calcMethod" TEXT NOT NULL DEFAULT 'fixed',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HardwareRequirement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."HardwareRequirementOption" (
    "id" SERIAL NOT NULL,
    "requirementId" INTEGER NOT NULL,
    "brandId" INTEGER NOT NULL,
    "hardwareProductId" INTEGER NOT NULL,

    CONSTRAINT "HardwareRequirementOption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ProductOption" (
    "id" TEXT NOT NULL,
    "internalName" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "optionType" TEXT NOT NULL,
    "description" TEXT,
    "required" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "productId" INTEGER NOT NULL,
    "displayStyle" TEXT DEFAULT 'Buttons',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductOption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ProductOptionValue" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "price" DECIMAL(65,30) NOT NULL DEFAULT 0.00,
    "productOptionId" TEXT NOT NULL,

    CONSTRAINT "ProductOptionValue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."QuotationItem" (
    "id" SERIAL NOT NULL,
    "quotationId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,
    "productName" TEXT,
    "doorStyleId" INTEGER,
    "doorStyleName" TEXT,
    "colorId" INTEGER,
    "colorName" TEXT,
    "finishId" INTEGER,
    "finishName" TEXT,
    "dimensions" JSONB NOT NULL,
    "selectedOptions" JSONB,
    "quantity" INTEGER NOT NULL,
    "unitPrice" DOUBLE PRECISION NOT NULL,
    "totalPrice" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuotationItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."addresses" (
    "id" SERIAL NOT NULL,
    "address1" TEXT NOT NULL,
    "address2" TEXT,
    "city" TEXT NOT NULL,
    "province" TEXT,
    "country" TEXT NOT NULL,
    "zip" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Order" (
    "id" SERIAL NOT NULL,
    "orderNumber" TEXT NOT NULL,
    "quotationId" INTEGER NOT NULL,
    "customerName" TEXT NOT NULL,
    "customerEmail" TEXT NOT NULL,
    "customerPhone" TEXT,
    "company" TEXT,
    "abn" TEXT,
    "shopifyCustomerId" TEXT,
    "jobNumber" TEXT,
    "jobName" TEXT,
    "bookingId" INTEGER,
    "billingAddressId" INTEGER,
    "shippingAddressId" INTEGER,
    "subtotal" DOUBLE PRECISION NOT NULL,
    "tax" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "discount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total" DOUBLE PRECISION NOT NULL,
    "status" "public"."OrderStatus" NOT NULL DEFAULT 'PENDING',
    "productionstatus" "public"."ProductionStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "paymentStatus" "public"."PaymentStatus" NOT NULL DEFAULT 'UNPAID',
    "notes" TEXT,
    "lastDateofBooking" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."OrderItem" (
    "id" SERIAL NOT NULL,
    "orderId" INTEGER NOT NULL,
    "productId" INTEGER,
    "productName" TEXT NOT NULL,
    "sku" TEXT,
    "doorStyleName" TEXT,
    "colorName" TEXT,
    "finishName" TEXT,
    "dimensions" JSONB NOT NULL,
    "selectedOptions" JSONB,
    "quantity" INTEGER NOT NULL,
    "unitPrice" DOUBLE PRECISION NOT NULL,
    "totalPrice" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ProductionStatusLog" (
    "id" TEXT NOT NULL,
    "orderId" INTEGER NOT NULL,
    "fromStatus" "public"."ProductionStatus" NOT NULL,
    "toStatus" "public"."ProductionStatus" NOT NULL,
    "changedBy" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductionStatusLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."DepotLocations" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "suburb" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "postcode" INTEGER NOT NULL,
    "companyName" TEXT,
    "timing" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DepotLocations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Bookings" (
    "id" SERIAL NOT NULL,
    "company" TEXT,
    "jobName" TEXT,
    "jobNumber" TEXT,
    "addressline1" TEXT,
    "assemblyType" TEXT,
    "fulfilmentType" TEXT,
    "availableDate" TIMESTAMP(3),
    "notes" TEXT,
    "isBookingMade" BOOLEAN NOT NULL DEFAULT false,
    "depotId" INTEGER,
    "tracking_number" TEXT,
    "connote_file" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Bookings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."_DoorStyleColors" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_DoorStyleColors_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "public"."_DoorStyleFinishes" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_DoorStyleFinishes_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "HardwareCategory_name_key" ON "public"."HardwareCategory"("name");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "public"."User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Role_name_key" ON "public"."Role"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Category_slug_key" ON "public"."Category"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "SubCategory_slug_key" ON "public"."SubCategory"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Pricing_slug_key" ON "public"."Pricing"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "ProductDoorStyle_productId_doorStyleId_key" ON "public"."ProductDoorStyle"("productId", "doorStyleId");

-- CreateIndex
CREATE UNIQUE INDEX "Order_quotationId_key" ON "public"."Order"("quotationId");

-- CreateIndex
CREATE UNIQUE INDEX "Order_bookingId_key" ON "public"."Order"("bookingId");

-- CreateIndex
CREATE INDEX "ProductionStatusLog_orderId_idx" ON "public"."ProductionStatusLog"("orderId");

-- CreateIndex
CREATE INDEX "Bookings_depotId_idx" ON "public"."Bookings"("depotId");

-- CreateIndex
CREATE INDEX "_DoorStyleColors_B_index" ON "public"."_DoorStyleColors"("B");

-- CreateIndex
CREATE INDEX "_DoorStyleFinishes_B_index" ON "public"."_DoorStyleFinishes"("B");

-- AddForeignKey
ALTER TABLE "public"."Messages" ADD CONSTRAINT "Messages_quotation_id_fkey" FOREIGN KEY ("quotation_id") REFERENCES "public"."Quotations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ClientDocuments" ADD CONSTRAINT "ClientDocuments_quotation_id_fkey" FOREIGN KEY ("quotation_id") REFERENCES "public"."Quotations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."HardwareTypes" ADD CONSTRAINT "HardwareTypes_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "public"."HardwareCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."HardwareProducts" ADD CONSTRAINT "HardwareProducts_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "public"."HardwareBrands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."HardwareProducts" ADD CONSTRAINT "HardwareProducts_htypeId_fkey" FOREIGN KEY ("htypeId") REFERENCES "public"."HardwareTypes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."User" ADD CONSTRAINT "User_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "public"."Role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."SubCategory" ADD CONSTRAINT "SubCategory_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."SubCategory" ADD CONSTRAINT "SubCategory_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "public"."SubCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Product" ADD CONSTRAINT "Product_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "public"."Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Product" ADD CONSTRAINT "Product_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."SubCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Product" ADD CONSTRAINT "Product_subcategory_id_fkey" FOREIGN KEY ("subcategory_id") REFERENCES "public"."SubCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductDoorStyle" ADD CONSTRAINT "ProductDoorStyle_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductDoorStyle" ADD CONSTRAINT "ProductDoorStyle_doorStyleId_fkey" FOREIGN KEY ("doorStyleId") REFERENCES "public"."DoorStyle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductComponent" ADD CONSTRAINT "ProductComponent_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."HardwareRequirement" ADD CONSTRAINT "HardwareRequirement_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."HardwareRequirement" ADD CONSTRAINT "HardwareRequirement_hardwareTypeId_fkey" FOREIGN KEY ("hardwareTypeId") REFERENCES "public"."HardwareTypes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."HardwareRequirementOption" ADD CONSTRAINT "HardwareRequirementOption_requirementId_fkey" FOREIGN KEY ("requirementId") REFERENCES "public"."HardwareRequirement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."HardwareRequirementOption" ADD CONSTRAINT "HardwareRequirementOption_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "public"."HardwareBrands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."HardwareRequirementOption" ADD CONSTRAINT "HardwareRequirementOption_hardwareProductId_fkey" FOREIGN KEY ("hardwareProductId") REFERENCES "public"."HardwareProducts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductOption" ADD CONSTRAINT "ProductOption_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductOptionValue" ADD CONSTRAINT "ProductOptionValue_productOptionId_fkey" FOREIGN KEY ("productOptionId") REFERENCES "public"."ProductOption"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."QuotationItem" ADD CONSTRAINT "QuotationItem_quotationId_fkey" FOREIGN KEY ("quotationId") REFERENCES "public"."Quotations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Order" ADD CONSTRAINT "Order_quotationId_fkey" FOREIGN KEY ("quotationId") REFERENCES "public"."Quotations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Order" ADD CONSTRAINT "Order_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "public"."Bookings"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Order" ADD CONSTRAINT "Order_billingAddressId_fkey" FOREIGN KEY ("billingAddressId") REFERENCES "public"."addresses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Order" ADD CONSTRAINT "Order_shippingAddressId_fkey" FOREIGN KEY ("shippingAddressId") REFERENCES "public"."addresses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."OrderItem" ADD CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "public"."Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."OrderItem" ADD CONSTRAINT "OrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductionStatusLog" ADD CONSTRAINT "ProductionStatusLog_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "public"."Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Bookings" ADD CONSTRAINT "Bookings_depotId_fkey" FOREIGN KEY ("depotId") REFERENCES "public"."DepotLocations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."_DoorStyleColors" ADD CONSTRAINT "_DoorStyleColors_A_fkey" FOREIGN KEY ("A") REFERENCES "public"."DoorColor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."_DoorStyleColors" ADD CONSTRAINT "_DoorStyleColors_B_fkey" FOREIGN KEY ("B") REFERENCES "public"."DoorStyle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."_DoorStyleFinishes" ADD CONSTRAINT "_DoorStyleFinishes_A_fkey" FOREIGN KEY ("A") REFERENCES "public"."DoorFinishes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."_DoorStyleFinishes" ADD CONSTRAINT "_DoorStyleFinishes_B_fkey" FOREIGN KEY ("B") REFERENCES "public"."DoorStyle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
