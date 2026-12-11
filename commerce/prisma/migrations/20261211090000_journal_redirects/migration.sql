-- CreateTable
CREATE TABLE `journal_redirects` (
    `from_slug` VARCHAR(160) NOT NULL,
    `post_id` CHAR(26) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `journal_redirects_post_id_idx`(`post_id`),
    PRIMARY KEY (`from_slug`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
