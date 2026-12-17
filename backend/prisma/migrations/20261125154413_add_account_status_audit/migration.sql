BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
CREATE TYPE "AccountAuditAction" AS ENUM ('APPROVE','SUSPEND','BLOCK','REACTIVATE','REVOKE_SESSIONS');
CREATE TABLE "AccountStatusAudit" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "actorId" TEXT NOT NULL,
  "previousStatus" "AccountStatus" NOT NULL,
  "newStatus" "AccountStatus" NOT NULL,
  "action" "AccountAuditAction" NOT NULL,
  "reason" TEXT NOT NULL,
  "revokedSessions" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AccountStatusAudit_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "AccountStatusAudit_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "AccountStatusAudit_reason_check" CHECK (char_length(btrim("reason")) BETWEEN 5 AND 1000),
  CONSTRAINT "AccountStatusAudit_sessions_check" CHECK ("revokedSessions" >= 0),
  CONSTRAINT "AccountStatusAudit_actor_check" CHECK ("actorId" <> "userId")
);
CREATE INDEX "AccountStatusAudit_userId_createdAt_id_idx" ON "AccountStatusAudit"("userId", "createdAt" DESC, "id");
CREATE INDEX "AccountStatusAudit_actorId_createdAt_idx" ON "AccountStatusAudit"("actorId", "createdAt" DESC);
ALTER TABLE "User" ADD CONSTRAINT "User_account_status_consistency" CHECK (
  CASE WHEN "role" = 'MEMBRE' THEN
    "accountStatus" IS NOT NULL AND (
      ("accountStatus" = 'ACTIVE' AND "isActive" AND "emailVerifiedAt" IS NOT NULL)
      OR ("accountStatus" = 'PENDING_VERIFICATION' AND NOT "isActive" AND "emailVerifiedAt" IS NULL)
      OR ("accountStatus" IN ('UNDER_REVIEW','SUSPENDED') AND NOT "isActive" AND "emailVerifiedAt" IS NOT NULL)
      OR ("accountStatus" = 'BLOCKED' AND NOT "isActive")
    )
  ELSE "accountStatus" IS NULL END
);
COMMIT;
