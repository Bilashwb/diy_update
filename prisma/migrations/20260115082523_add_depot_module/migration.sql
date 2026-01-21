-- CreateTable
CREATE TABLE `DepotLocations` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `address` VARCHAR(191) NOT NULL,
    `suburb` VARCHAR(191) NOT NULL,
    `state` VARCHAR(191) NOT NULL,
    `postcode` INTEGER NOT NULL,
    `companyName` VARCHAR(191) NULL,
    `timing` JSON NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Bookings` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `company` VARCHAR(191) NULL,
    `jobName` VARCHAR(191) NULL,
    `jobNumber` VARCHAR(191) NULL,
    `addressline1` VARCHAR(191) NULL,
    `assemblyType` VARCHAR(191) NULL,
    `fulfilmentType` VARCHAR(191) NULL,
    `availableDate` DATETIME(3) NULL,
    `notes` TEXT NULL,
    `isBookingMade` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
