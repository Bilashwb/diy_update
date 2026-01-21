-- CreateTable
CREATE TABLE `HardwareBrands` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `url` VARCHAR(191) NULL,
    `status` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `HardwareTypes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `category` VARCHAR(191) NULL,
    `status` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `HardwareProducts` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `brandId` INTEGER NOT NULL,
    `htypeId` INTEGER NULL,
    `description` VARCHAR(191) NULL,
    `model_number` VARCHAR(191) NULL,
    `price` DOUBLE NULL,
    `markup` DOUBLE NULL,
    `status` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `HardwareProducts` ADD CONSTRAINT `HardwareProducts_brandId_fkey` FOREIGN KEY (`brandId`) REFERENCES `HardwareBrands`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `HardwareProducts` ADD CONSTRAINT `HardwareProducts_htypeId_fkey` FOREIGN KEY (`htypeId`) REFERENCES `HardwareTypes`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
