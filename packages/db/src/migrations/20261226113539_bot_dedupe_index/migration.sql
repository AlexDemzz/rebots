CREATE UNIQUE INDEX IF NOT EXISTS `item_source_bot_dedupe_idx` ON `item` (`source_id`,`dedupe_key`,lower("bot"));--> statement-breakpoint
DROP INDEX IF EXISTS `item_source_dedupe_idx`;
