/*
  Warnings:

  - You are about to drop the column `styleId` on the `doorfinishes` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE `doorfinishes` DROP FOREIGN KEY `DoorFinishes_styleId_fkey`;

-- DropIndex
DROP INDEX `DoorFinishes_styleId_fkey` ON `doorfinishes`;

-- AlterTable
ALTER TABLE `doorfinishes` DROP COLUMN `styleId`;

-- CreateTable
CREATE TABLE `_DoorStyleFinishes` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_DoorStyleFinishes_AB_unique`(`A`, `B`),
    INDEX `_DoorStyleFinishes_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `_DoorStyleFinishes` ADD CONSTRAINT `_DoorStyleFinishes_A_fkey` FOREIGN KEY (`A`) REFERENCES `DoorFinishes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_DoorStyleFinishes` ADD CONSTRAINT `_DoorStyleFinishes_B_fkey` FOREIGN KEY (`B`) REFERENCES `DoorStyle`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
