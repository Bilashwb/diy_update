-- AlterTable
ALTER TABLE `product` ADD COLUMN `cabinet_quantity` INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN `door_quantity` INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN `drawer_quantity` INTEGER NOT NULL DEFAULT 1;
