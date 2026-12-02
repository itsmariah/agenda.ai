-- AlterTable
ALTER TABLE "User" ADD COLUMN     "emailChangeExpires" TIMESTAMPTZ,
ADD COLUMN     "emailChangeToken" TEXT,
ADD COLUMN     "pendingEmail" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "User_emailChangeToken_key" ON "User"("emailChangeToken");

