-- AlterTable
ALTER TABLE `category` MODIFY `description` TEXT NULL;

-- AlterTable
ALTER TABLE `doorstyle` MODIFY `description` TEXT NULL;

-- AlterTable
ALTER TABLE `hardwarebrands` MODIFY `description` TEXT NULL;

-- AlterTable
ALTER TABLE `hardwareproducts` MODIFY `description` TEXT NULL;

-- AlterTable
ALTER TABLE `hardwaretypes` MODIFY `description` TEXT NULL;

-- AlterTable
ALTER TABLE `messages` MODIFY `message` TEXT NOT NULL;

-- AlterTable
ALTER TABLE `pricing` MODIFY `description` TEXT NULL;

-- AlterTable
ALTER TABLE `product` MODIFY `description` TEXT NULL;

-- AlterTable
ALTER TABLE `productoption` MODIFY `description` TEXT NULL;

-- AlterTable
ALTER TABLE `session` MODIFY `scope` TEXT NULL;

-- AlterTable
ALTER TABLE `subcategory` MODIFY `description` TEXT NULL;
