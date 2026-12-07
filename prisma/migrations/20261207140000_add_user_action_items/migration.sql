-- CreateEnum
CREATE TYPE "ActionItemStatus" AS ENUM ('PENDING', 'COMPLETED', 'DISMISSED');

-- CreateTable
CREATE TABLE "user_action_items" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "key" VARCHAR(80) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "description" VARCHAR(500),
    "status" "ActionItemStatus" NOT NULL DEFAULT 'PENDING',
    "due_date" DATE,
    "completed_at" TIMESTAMP(3),
    "dismissed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_action_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_action_items_user_id_status_idx" ON "user_action_items"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "user_action_items_user_id_key_key" ON "user_action_items"("user_id", "key");

-- AddForeignKey
ALTER TABLE "user_action_items" ADD CONSTRAINT "user_action_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
