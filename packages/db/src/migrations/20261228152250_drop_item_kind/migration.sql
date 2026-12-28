UPDATE `item` SET `actions` = '[{"id":"done","label":"Done","style":"primary"}]' WHERE `kind` = 'todo' AND `actions` = '[]' AND `status` IN ('open', 'snoozed');--> statement-breakpoint
ALTER TABLE `item` DROP COLUMN `kind`;
