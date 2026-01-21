-- AlterTable
ALTER TABLE `subcategory` ADD COLUMN `pricingId` INTEGER NULL;

-- CreateTable
CREATE TABLE `Pricing` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `key` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `label` VARCHAR(191) NULL,
    `codeRef` VARCHAR(191) NOT NULL,
    `value` DOUBLE NULL,
    `unit` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Pricing_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `SubCategory` ADD CONSTRAINT `SubCategory_pricingId_fkey` FOREIGN KEY (`pricingId`) REFERENCES `Pricing`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
