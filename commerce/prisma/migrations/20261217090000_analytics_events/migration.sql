-- CreateTable
CREATE TABLE `analytics_events` (
    `id` CHAR(26) NOT NULL,
    `at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `site` VARCHAR(8) NOT NULL,
    `session` VARCHAR(32) NOT NULL,
    `kind` VARCHAR(8) NOT NULL,
    `path` VARCHAR(200) NOT NULL,
    `funnel` VARCHAR(24) NULL,
    `step` VARCHAR(24) NULL,
    `item` VARCHAR(80) NULL,
    `target` VARCHAR(300) NULL,
    `referrer` VARCHAR(120) NULL,
    `device` VARCHAR(8) NOT NULL,

    INDEX `analytics_events_kind_at_idx`(`kind`, `at`),
    INDEX `analytics_events_funnel_at_idx`(`funnel`, `at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
