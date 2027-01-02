-- Record when a pending action item is dismissed.

ALTER TABLE "user_action_items" ADD COLUMN "dismissed_at" TIMESTAMP(3);
