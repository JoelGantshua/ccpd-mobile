BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
CREATE TYPE "AccountStatus" AS ENUM ('PENDING_VERIFICATION', 'ACTIVE', 'UNDER_REVIEW', 'SUSPENDED', 'BLOCKED');
ALTER TABLE "User" ADD COLUMN "accountStatus" "AccountStatus";
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM "User" WHERE "isActive" AND "emailVerifiedAt" IS NULL) THEN
    RAISE EXCEPTION 'Active unverified account detected';
  END IF;
END $$;
UPDATE "User" SET "accountStatus" = CASE
  WHEN "emailVerifiedAt" IS NULL THEN 'PENDING_VERIFICATION'::"AccountStatus"
  WHEN "isActive" THEN 'ACTIVE'::"AccountStatus"
  ELSE 'UNDER_REVIEW'::"AccountStatus" END
WHERE "role" = 'MEMBRE';
COMMIT;
