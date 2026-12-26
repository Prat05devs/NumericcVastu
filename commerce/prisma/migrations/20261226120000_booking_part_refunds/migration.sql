-- How much of a website booking was given back, so a part refund no longer looks like a full one.
-- AlterTable
ALTER TABLE `service_bookings` ADD COLUMN `refunded_minor` BIGINT NOT NULL DEFAULT 0;

UPDATE `service_bookings` SET `refunded_minor` = `amount_minor` WHERE `payment_status` = 'REFUNDED';
