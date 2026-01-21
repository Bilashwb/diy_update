-- AlterTable
ALTER TABLE `product` ADD COLUMN `assembly` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `carcass_charge` DOUBLE NOT NULL DEFAULT 0,
    ADD COLUMN `complete_assembly_charge` DOUBLE NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE `ProductComponent` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(191) NOT NULL,
    `quantity` DOUBLE NULL,
    `width_formula` VARCHAR(191) NULL,
    `height_formula` VARCHAR(191) NULL,
    `product_id` INTEGER NOT NULL,
    `is_door` BOOLEAN NOT NULL DEFAULT false,
    `is_hardware` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProductHardware` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NULL,
    `hardware_type` VARCHAR(191) NULL,
    `calculation` VARCHAR(191) NULL,
    `product_id` INTEGER NOT NULL,
    `notes` VARCHAR(191) NULL,
    `is_hardware` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ProductComponent` ADD CONSTRAINT `ProductComponent_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `Product`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductHardware` ADD CONSTRAINT `ProductHardware_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `Product`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
