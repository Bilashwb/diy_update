-- CreateTable
CREATE TABLE `Quotations` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `company` VARCHAR(191) NULL,
    `abn` VARCHAR(191) NULL,
    `note` VARCHAR(191) NULL,
    `shopify_customer_id` VARCHAR(191) NULL,
    `validity` INTEGER NOT NULL,
    `status` INTEGER NOT NULL DEFAULT 0,
    `email_send` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
