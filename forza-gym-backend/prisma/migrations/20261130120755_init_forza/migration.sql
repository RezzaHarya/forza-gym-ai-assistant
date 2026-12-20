-- CreateEnum
CREATE TYPE "MuscleGroup" AS ENUM ('LEGS', 'CHEST', 'BACK', 'FULL_BODY');

-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('ADMIN');

-- CreateTable
CREATE TABLE "equipments" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "name_normalized" VARCHAR(60) NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "muscle_group" "MuscleGroup",
    "is_available" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "equipments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exercise_references" (
    "id" SERIAL NOT NULL,
    "exercise_name" VARCHAR(100) NOT NULL,
    "muscle_group" "MuscleGroup",
    "equipment_id" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "exercise_references_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admins" (
    "id" SERIAL NOT NULL,
    "username" VARCHAR(40) NOT NULL,
    "email" VARCHAR(120),
    "password_hash" VARCHAR(255) NOT NULL,
    "role" "AdminRole" NOT NULL DEFAULT 'ADMIN',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admins_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "equipments_name_key" ON "equipments"("name");

-- CreateIndex
CREATE UNIQUE INDEX "equipments_name_normalized_key" ON "equipments"("name_normalized");

-- CreateIndex
CREATE UNIQUE INDEX "exercise_references_exercise_name_equipment_id_key" ON "exercise_references"("exercise_name", "equipment_id");

-- CreateIndex
CREATE UNIQUE INDEX "admins_username_key" ON "admins"("username");

-- CreateIndex
CREATE UNIQUE INDEX "admins_email_key" ON "admins"("email");

-- AddForeignKey
ALTER TABLE "exercise_references" ADD CONSTRAINT "exercise_references_equipment_id_fkey" FOREIGN KEY ("equipment_id") REFERENCES "equipments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TYPE "MuscleGroup" ADD VALUE IF NOT EXISTS 'CARDIO';
ALTER TYPE "MuscleGroup" ADD VALUE IF NOT EXISTS 'QUADRICEPS';
ALTER TYPE "MuscleGroup" ADD VALUE IF NOT EXISTS 'LATS';
ALTER TYPE "MuscleGroup" ADD VALUE IF NOT EXISTS 'SHOULDERS';
ALTER TYPE "MuscleGroup" ADD VALUE IF NOT EXISTS 'BICEPS';
ALTER TYPE "MuscleGroup" ADD VALUE IF NOT EXISTS 'TRICEPS';