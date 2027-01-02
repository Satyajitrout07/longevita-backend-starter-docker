-- Upgrade existing catalog tables (older partial schema) and add lab reports.

ALTER TABLE "health_test_categories"
  ALTER COLUMN "name" TYPE VARCHAR(120),
  ALTER COLUMN "tagline" TYPE TEXT;

ALTER TABLE "health_tests"
  ALTER COLUMN "id" TYPE VARCHAR(80);

ALTER TABLE "health_tests"
  ADD COLUMN IF NOT EXISTS "group_name" VARCHAR(80),
  ADD COLUMN IF NOT EXISTS "popular" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "sample_type" VARCHAR(80),
  ADD COLUMN IF NOT EXISTS "placeholder_price" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "short_description" TEXT,
  ADD COLUMN IF NOT EXISTS "preparation" TEXT;

UPDATE "health_tests"
SET
  "placeholder_price" = COALESCE("placeholder_price", "price"),
  "group_name" = COALESCE("group_name", 'General'),
  "sample_type" = COALESCE("sample_type", 'Venous Blood Draw'),
  "short_description" = COALESCE("short_description", ''),
  "preparation" = COALESCE("preparation", '');

ALTER TABLE "health_tests"
  ALTER COLUMN "group_name" SET NOT NULL,
  ALTER COLUMN "sample_type" SET NOT NULL,
  ALTER COLUMN "placeholder_price" SET NOT NULL,
  ALTER COLUMN "short_description" SET NOT NULL,
  ALTER COLUMN "preparation" SET NOT NULL;

ALTER TABLE "health_tests" DROP COLUMN IF EXISTS "price";
ALTER TABLE "health_tests" DROP COLUMN IF EXISTS "is_active";

DROP INDEX IF EXISTS "health_tests_category_id_idx";

CREATE INDEX IF NOT EXISTS "health_tests_category_id_popular_idx"
  ON "health_tests"("category_id", "popular");

CREATE TABLE IF NOT EXISTS "health_test_reports" (
    "id" UUID NOT NULL,
    "booking_id" UUID NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "notes" TEXT,
    "file_url" VARCHAR(500) NOT NULL,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "health_test_reports_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "health_test_reports_booking_id_idx"
  ON "health_test_reports"("booking_id");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'health_test_reports_booking_id_fkey'
  ) THEN
    ALTER TABLE "health_test_reports"
      ADD CONSTRAINT "health_test_reports_booking_id_fkey"
      FOREIGN KEY ("booking_id") REFERENCES "health_test_bookings"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
