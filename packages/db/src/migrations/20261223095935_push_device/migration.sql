CREATE TABLE `push_device` (
	`token` text PRIMARY KEY,
	`user_id` text NOT NULL,
	`platform` text NOT NULL,
	`receipt_id` text,
	`receipt_due_at` integer,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	CONSTRAINT `fk_push_device_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX `push_device_user_idx` ON `push_device` (`user_id`);--> statement-breakpoint
CREATE INDEX `push_device_receipt_idx` ON `push_device` (`receipt_due_at`);