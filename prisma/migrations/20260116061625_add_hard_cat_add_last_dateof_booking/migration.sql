/*
  Warnings:

  - You are about to drop the column `category` on the `hardwaretypes` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `hardwaretypes` DROP COLUMN `category`,
    ADD COLUMN `categoryId` INTEGER NULL;

-- AlterTable
ALTER TABLE `order` ADD COLUMN `lastDateofBooking` DATETIME(3) NULL;

-- CreateTable
CREATE TABLE `HardwareCategory` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `status` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `HardwareCategory_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `HardwareTypes` ADD CONSTRAINT `HardwareTypes_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `HardwareCategory`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
