-- AlterTable
ALTER TABLE "users" ADD COLUMN     "date_of_birth" DATE,
ADD COLUMN     "gender" VARCHAR(20),
ADD COLUMN     "height_cm" DOUBLE PRECISION,
ADD COLUMN     "mobile" VARCHAR(20),
ADD COLUMN     "profile_image" TEXT;
