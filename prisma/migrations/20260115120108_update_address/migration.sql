/*
  Warnings:

  - Made the column `quotationId` on table `order` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE `order` DROP FOREIGN KEY `Order_quotationId_fkey`;

-- DropIndex
DROP INDEX `Order_orderNumber_key` ON `order`;

-- AlterTable
ALTER TABLE `order` MODIFY `quotationId` INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE `Order` ADD CONSTRAINT `Order_quotationId_fkey` FOREIGN KEY (`quotationId`) REFERENCES `Quotations`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
