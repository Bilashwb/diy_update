-- AlterTable
ALTER TABLE `product` ADD COLUMN `shopify_product_id` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `quotations` ADD COLUMN `shopify_order_id` VARCHAR(191) NULL;
