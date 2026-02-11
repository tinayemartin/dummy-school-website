/*
  Warnings:

  - Added the required column `cityOrVillage` to the `Student` table without a default value. This is not possible if the table is not empty.
  - Added the required column `district` to the `Student` table without a default value. This is not possible if the table is not empty.
  - Added the required column `homeAddressLine1` to the `Student` table without a default value. This is not possible if the table is not empty.
  - Added the required column `province` to the `Student` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Student" ADD COLUMN     "cityOrVillage" TEXT NOT NULL,
ADD COLUMN     "district" TEXT NOT NULL,
ADD COLUMN     "homeAddressLine1" TEXT NOT NULL,
ADD COLUMN     "homeAddressLine2" TEXT,
ADD COLUMN     "province" TEXT NOT NULL;
