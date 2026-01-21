-- CreateTable
CREATE TABLE `QuotationItem` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `quotationId` INTEGER NOT NULL,
    `productId` INTEGER NOT NULL,
    `productName` VARCHAR(191) NULL,
    `doorStyleId` INTEGER NULL,
    `doorStyleName` VARCHAR(191) NULL,
    `colorId` INTEGER NULL,
    `colorName` VARCHAR(191) NULL,
    `finishId` INTEGER NULL,
    `finishName` VARCHAR(191) NULL,
    `dimensions` JSON NOT NULL,
    `selectedOptions` JSON NULL,
    `quantity` INTEGER NOT NULL,
    `unitPrice` DOUBLE NOT NULL,
    `totalPrice` DOUBLE NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `QuotationItem` ADD CONSTRAINT `QuotationItem_quotationId_fkey` FOREIGN KEY (`quotationId`) REFERENCES `Quotations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
