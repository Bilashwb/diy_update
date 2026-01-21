/*
  Warnings:

  - The values [MANUFACTURING] on the enum `Order_status` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterTable
ALTER TABLE `order` ADD COLUMN `productionstatus` ENUM('NOT_STARTED', 'AWAITING_APPROVAL', 'APPROVED', 'CUTTING', 'ASSEMBLY', 'FINISHING', 'QUALITY_CHECK', 'COMPLETED') NOT NULL DEFAULT 'NOT_STARTED',
    MODIFY `status` ENUM('PENDING', 'CONFIRMED', 'PROCESSING', 'PRODUCTION', 'READY_FOR_DISPATCH', 'DISPATCHED', 'DELIVERED', 'CANCELLED') NOT NULL DEFAULT 'PENDING';

-- CreateTable
CREATE TABLE `ProductionStatusLog` (
    `id` VARCHAR(191) NOT NULL,
    `orderId` INTEGER NOT NULL,
    `fromStatus` ENUM('NOT_STARTED', 'AWAITING_APPROVAL', 'APPROVED', 'CUTTING', 'ASSEMBLY', 'FINISHING', 'QUALITY_CHECK', 'COMPLETED') NOT NULL,
    `toStatus` ENUM('NOT_STARTED', 'AWAITING_APPROVAL', 'APPROVED', 'CUTTING', 'ASSEMBLY', 'FINISHING', 'QUALITY_CHECK', 'COMPLETED') NOT NULL,
    `changedBy` VARCHAR(191) NULL,
    `note` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ProductionStatusLog_orderId_idx`(`orderId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ProductionStatusLog` ADD CONSTRAINT `ProductionStatusLog_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
