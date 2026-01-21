-- CreateTable
CREATE TABLE `Messages` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `quotation_id` INTEGER NOT NULL,
    `message` VARCHAR(191) NOT NULL,
    `sender` ENUM('client', 'admin') NOT NULL,
    `attachment` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ClientDocuments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `customer_email` VARCHAR(191) NOT NULL,
    `attachment` VARCHAR(191) NULL,
    `quotation_id` INTEGER NULL,
    `status` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Messages` ADD CONSTRAINT `Messages_quotation_id_fkey` FOREIGN KEY (`quotation_id`) REFERENCES `Quotations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ClientDocuments` ADD CONSTRAINT `ClientDocuments_quotation_id_fkey` FOREIGN KEY (`quotation_id`) REFERENCES `Quotations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
