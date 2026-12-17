BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

ALTER TABLE "Participation"
ADD COLUMN "acceptedConfidentiality" BOOLEAN,
ADD COLUMN "acceptedRules" BOOLEAN,
ADD COLUMN "certifiedAccuracy" BOOLEAN,
ADD COLUMN "city" TEXT,
ADD COLUMN "commitmentAcceptedAt" TIMESTAMP(3),
ADD COLUMN "commitmentVersion" TEXT,
ADD COLUMN "component" TEXT,
ADD COLUMN "electoralInfo" TEXT,
ADD COLUMN "firstName" TEXT,
ADD COLUMN "institution" TEXT,
ADD COLUMN "lastName" TEXT,
ADD COLUMN "municipality" TEXT,
ADD COLUMN "participationType" TEXT,
ADD COLUMN "position" TEXT,
ADD COLUMN "signatureName" TEXT,
ADD COLUMN "signedAtPlace" TEXT,
ADD COLUMN "signedDate" TIMESTAMP(3),
ADD COLUMN "userId" TEXT;

ALTER TABLE "User"
ADD COLUMN "city" TEXT,
ADD COLUMN "component" TEXT,
ADD COLUMN "electoralInfo" TEXT,
ADD COLUMN "firstName" TEXT,
ADD COLUMN "institution" TEXT,
ADD COLUMN "lastName" TEXT,
ADD COLUMN "municipality" TEXT,
ADD COLUMN "phone" TEXT,
ADD COLUMN "position" TEXT;

CREATE INDEX "Participation_userId_createdAt_id_idx"
ON "Participation"("userId", "createdAt" DESC, "id");

ALTER TABLE "Participation"
ADD CONSTRAINT "Participation_userId_fkey"
FOREIGN KEY ("userId")
REFERENCES "User"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;

COMMIT;
