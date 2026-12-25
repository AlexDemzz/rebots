CREATE INDEX IF NOT EXISTS `item_source_status_idx` ON `item` (`source_id`,`status`,`picked_up_at`);--> statement-breakpoint
DROP INDEX IF EXISTS `item_source_answered_idx`;