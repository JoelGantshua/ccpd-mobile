BEGIN;

SET LOCAL lock_timeout = '5s';

SET LOCAL statement_timeout = '60s';

ALTER TABLE "User"
  ADD COLUMN "gender" TEXT,
  ADD COLUMN "ageGroup" TEXT,
  ADD COLUMN "sector" TEXT,
  ADD COLUMN "professionalCategory" TEXT,
  ADD COLUMN "politicalMandate" TEXT;

ALTER TABLE "Participation"
  ADD COLUMN "gender" TEXT,
  ADD COLUMN "ageGroup" TEXT,
  ADD COLUMN "sector" TEXT,
  ADD COLUMN "professionalCategory" TEXT,
  ADD COLUMN "politicalMandate" TEXT;

COMMIT;
