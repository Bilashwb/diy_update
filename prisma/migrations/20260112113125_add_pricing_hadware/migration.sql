/*
  Warnings:

  - You are about to drop the column `height_formula` on the `productcomponent` table. All the data in the column will be lost.
  - You are about to drop the column `width_formula` on the `productcomponent` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `productcomponent` DROP COLUMN `height_formula`,
    DROP COLUMN `width_formula`,
    ADD COLUMN `formula` VARCHAR(191) NULL;
