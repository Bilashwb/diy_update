-- AlterTable
ALTER TABLE `bookings` ADD COLUMN `depotId` INTEGER NULL;

-- CreateIndex
CREATE INDEX `Bookings_depotId_idx` ON `Bookings`(`depotId`);

-- AddForeignKey
ALTER TABLE `Bookings` ADD CONSTRAINT `Bookings_depotId_fkey` FOREIGN KEY (`depotId`) REFERENCES `DepotLocations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
