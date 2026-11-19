-- CreateTable
CREATE TABLE `journal_posts` (
    `id` CHAR(26) NOT NULL,
    `slug` VARCHAR(160) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `summary` VARCHAR(200) NOT NULL DEFAULT '',
    `seo_title` VARCHAR(80) NOT NULL DEFAULT '',
    `focus_keyword` VARCHAR(80) NOT NULL DEFAULT '',
    `tags_json` JSON NOT NULL,
    `category` VARCHAR(40) NOT NULL,
    `cover_json` JSON NULL,
    `blocks_json` JSON NOT NULL,
    `faqs_json` JSON NOT NULL,
    `author` VARCHAR(120) NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    `version` INTEGER NOT NULL DEFAULT 0,
    `created_by` CHAR(26) NULL,
    `updated_by` CHAR(26) NULL,
    `published_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `journal_posts_slug_key`(`slug`),
    INDEX `journal_posts_status_published_at_idx`(`status`, `published_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
