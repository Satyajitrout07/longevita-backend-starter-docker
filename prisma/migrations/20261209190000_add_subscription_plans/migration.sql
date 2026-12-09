-- A plan defines a member subscription.
-- users 1 — 0..1 user_subscriptions
-- plans 1 — many user_subscriptions

CREATE TABLE IF NOT EXISTS "plans" (
  "id" UUID NOT NULL,
  "code" VARCHAR(40) NOT NULL,
  "name" VARCHAR(60) NOT NULL,
  "price_monthly" DOUBLE PRECISION NOT NULL,
  "price_annual" DOUBLE PRECISION NOT NULL,
  "features" JSONB NOT NULL,
  CONSTRAINT "plans_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "plans_code_key" ON "plans"("code");

-- One starter plan so registration has a row to attach.
-- Prices and features are edited through the admin plan API.
INSERT INTO "plans" ("id", "code", "name", "price_monthly", "price_annual", "features")
SELECT gen_random_uuid(), 'standard', 'Standard', 0, 0, '[]'::jsonb
WHERE NOT EXISTS (SELECT 1 FROM "plans" WHERE "code" = 'standard');

ALTER TABLE "user_subscriptions" ADD COLUMN IF NOT EXISTS "plan_id" UUID;

UPDATE "user_subscriptions" AS subscription
SET "plan_id" = plan."id"
FROM "plans" AS plan
WHERE subscription."plan_id" IS NULL
  AND lower(subscription."plan_name") = lower(plan."name");

UPDATE "user_subscriptions"
SET "plan_id" = (SELECT "id" FROM "plans" WHERE "code" = 'standard')
WHERE "plan_id" IS NULL;

ALTER TABLE "user_subscriptions" ALTER COLUMN "plan_id" SET NOT NULL;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'user_subscriptions'
      AND column_name = 'plan_name'
      AND column_default IS NOT NULL
  ) THEN
    ALTER TABLE "user_subscriptions" ALTER COLUMN "plan_name" DROP DEFAULT;
  END IF;
END $$;

DO $$ BEGIN
  ALTER TABLE "user_subscriptions"
    ADD CONSTRAINT "user_subscriptions_plan_id_fkey"
    FOREIGN KEY ("plan_id") REFERENCES "plans"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "user_subscriptions_plan_id_idx" ON "user_subscriptions"("plan_id");
