/*
  Warnings:

  - You are about to drop the column `codeRef` on the `pricing` table. All the data in the column will be lost.
  - You are about to drop the column `key` on the `pricing` table. All the data in the column will be lost.
  - You are about to drop the column `pricingId` on the `subcategory` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[slug]` on the table `Pricing` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `note` to the `Pricing` table without a default value. This is not possible if the table is not empty.
  - Added the required column `slug` to the `Pricing` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `subcategory` DROP FOREIGN KEY `SubCategory_pricingId_fkey`;

-- DropIndex
DROP INDEX `Pricing_key_key` ON `pricing`;

-- DropIndex
DROP INDEX `SubCategory_pricingId_fkey` ON `subcategory`;

-- AlterTable
ALTER TABLE `pricing` DROP COLUMN `codeRef`,
    DROP COLUMN `key`,
    ADD COLUMN `note` VARCHAR(191) NOT NULL,
    ADD COLUMN `slug` VARCHAR(191) NOT NULL;

-- AlterTable
ALTER TABLE `subcategory` DROP COLUMN `pricingId`;

-- CreateIndex
CREATE UNIQUE INDEX `Pricing_slug_key` ON `Pricing`(`slug`);
