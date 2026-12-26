-- Numerology reports bought beside the pieces at checkout.
-- CreateTable
CREATE TABLE `order_reports` (
    `order_id` CHAR(26) NOT NULL,
    `report` VARCHAR(20) NOT NULL,
    `title_snapshot` VARCHAR(120) NOT NULL,
    `price_paise` BIGINT NOT NULL,
    `link_encrypted` TEXT NOT NULL,

    PRIMARY KEY (`order_id`, `report`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `order_reports` ADD CONSTRAINT `order_reports_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
