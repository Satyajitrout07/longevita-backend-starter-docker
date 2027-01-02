-- AlterEnum
ALTER TYPE "BiomarkerType" ADD VALUE IF NOT EXISTS 'BLOOD_GLUCOSE';
ALTER TYPE "BiomarkerType" ADD VALUE IF NOT EXISTS 'TEMPERATURE';

-- CreateIndex
CREATE INDEX IF NOT EXISTS "biomarker_readings_user_id_recorded_at_idx" ON "biomarker_readings"("user_id", "recorded_at");
