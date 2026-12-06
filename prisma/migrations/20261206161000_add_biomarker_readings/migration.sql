-- CreateEnum
CREATE TYPE "BiomarkerMetric" AS ENUM ('WEIGHT', 'HEART_RATE', 'BLOOD_GLUCOSE', 'BLOOD_PRESSURE', 'TEMPERATURE');

-- CreateTable
CREATE TABLE "biomarker_readings" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "metric" "BiomarkerMetric" NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "value_secondary" DOUBLE PRECISION,
    "unit" VARCHAR(16) NOT NULL,
    "recorded_at" TIMESTAMP(3) NOT NULL,
    "note" VARCHAR(500),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "biomarker_readings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "biomarker_readings_user_id_recorded_at_idx" ON "biomarker_readings"("user_id", "recorded_at");

-- CreateIndex
CREATE INDEX "biomarker_readings_user_id_metric_recorded_at_idx" ON "biomarker_readings"("user_id", "metric", "recorded_at");

-- AddForeignKey
ALTER TABLE "biomarker_readings" ADD CONSTRAINT "biomarker_readings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
