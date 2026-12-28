UPDATE `item` SET `actions` = '[{"id":"done","label":"Done","style":"primary"}]' WHERE `kind` = 'todo' AND `actions` = '[]' AND `status` IN ('open', 'snoozed');--> statement-breakpoint
ALTER TABLE `item` ADD `series` text;--> statement-breakpoint
CREATE UNIQUE INDEX `item_series_idx` ON `item` (`source_id`,`series`,lower("bot")) WHERE "item"."series" is not null and "item"."answer" is null;