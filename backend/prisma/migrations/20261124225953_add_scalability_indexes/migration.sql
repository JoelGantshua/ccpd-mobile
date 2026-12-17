BEGIN;

CREATE INDEX "Opinion_createdAt_id_idx" ON "Opinion"("createdAt" DESC, "id" ASC);

CREATE INDEX "Opinion_provinceId_createdAt_id_idx" ON "Opinion"("provinceId", "createdAt" DESC, "id" ASC);

CREATE INDEX "Participation_createdAt_id_idx" ON "Participation"("createdAt" DESC, "id" ASC);

CREATE INDEX "Participation_provinceId_createdAt_id_idx" ON "Participation"("provinceId", "createdAt" DESC, "id" ASC);

CREATE INDEX "User_role_createdAt_id_idx" ON "User"("role", "createdAt" DESC, "id" ASC);

CREATE INDEX "User_role_provinceId_createdAt_id_idx" ON "User"("role", "provinceId", "createdAt" DESC, "id" ASC);

COMMIT;
