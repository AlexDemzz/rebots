ALTER TABLE `source` ADD `last_filed_at` integer;--> statement-breakpoint
UPDATE `source` SET `last_filed_at` = (SELECT max(`created_at`) FROM `item` WHERE `item`.`source_id` = `source`.`id`);
