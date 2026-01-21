-- DropForeignKey
ALTER TABLE `productcomponent` DROP FOREIGN KEY `ProductComponent_product_id_fkey`;

-- DropForeignKey
ALTER TABLE `productdoorstyle` DROP FOREIGN KEY `ProductDoorStyle_productId_fkey`;

-- DropForeignKey
ALTER TABLE `producthardware` DROP FOREIGN KEY `ProductHardware_product_id_fkey`;

-- DropIndex
DROP INDEX `ProductComponent_product_id_fkey` ON `productcomponent`;

-- DropIndex
DROP INDEX `ProductHardware_product_id_fkey` ON `producthardware`;

-- AddForeignKey
ALTER TABLE `ProductDoorStyle` ADD CONSTRAINT `ProductDoorStyle_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductComponent` ADD CONSTRAINT `ProductComponent_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `Product`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductHardware` ADD CONSTRAINT `ProductHardware_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `Product`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
