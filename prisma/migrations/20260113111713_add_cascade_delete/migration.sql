/*
  Warnings:

  - You are about to drop the `producthardware` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `hardwareproducts` DROP FOREIGN KEY `HardwareProducts_brandId_fkey`;

-- DropForeignKey
ALTER TABLE `hardwareproducts` DROP FOREIGN KEY `HardwareProducts_htypeId_fkey`;

-- DropForeignKey
ALTER TABLE `producthardware` DROP FOREIGN KEY `ProductHardware_product_id_fkey`;

-- DropIndex
DROP INDEX `HardwareProducts_brandId_fkey` ON `hardwareproducts`;

-- DropIndex
DROP INDEX `HardwareProducts_htypeId_fkey` ON `hardwareproducts`;

-- DropTable
DROP TABLE `producthardware`;

-- CreateTable
CREATE TABLE `HardwareRequirement` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `productId` INTEGER NOT NULL,
    `hardwareTypeId` INTEGER NOT NULL,
    `quantity` DOUBLE NOT NULL DEFAULT 1,
    `calcMethod` VARCHAR(191) NOT NULL DEFAULT 'fixed',
    `notes` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `HardwareRequirementOption` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `requirementId` INTEGER NOT NULL,
    `brandId` INTEGER NOT NULL,
    `hardwareProductId` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `HardwareProducts` ADD CONSTRAINT `HardwareProducts_brandId_fkey` FOREIGN KEY (`brandId`) REFERENCES `HardwareBrands`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `HardwareProducts` ADD CONSTRAINT `HardwareProducts_htypeId_fkey` FOREIGN KEY (`htypeId`) REFERENCES `HardwareTypes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `HardwareRequirement` ADD CONSTRAINT `HardwareRequirement_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `HardwareRequirement` ADD CONSTRAINT `HardwareRequirement_hardwareTypeId_fkey` FOREIGN KEY (`hardwareTypeId`) REFERENCES `HardwareTypes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `HardwareRequirementOption` ADD CONSTRAINT `HardwareRequirementOption_requirementId_fkey` FOREIGN KEY (`requirementId`) REFERENCES `HardwareRequirement`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `HardwareRequirementOption` ADD CONSTRAINT `HardwareRequirementOption_brandId_fkey` FOREIGN KEY (`brandId`) REFERENCES `HardwareBrands`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `HardwareRequirementOption` ADD CONSTRAINT `HardwareRequirementOption_hardwareProductId_fkey` FOREIGN KEY (`hardwareProductId`) REFERENCES `HardwareProducts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
