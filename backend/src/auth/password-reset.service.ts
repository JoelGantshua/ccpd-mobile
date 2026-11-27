import { Injectable, UnauthorizedException } from '@nestjs/common';
import { randomUUID, randomInt } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';
import { hashEmailCode } from './security/email-token.js';
import { encryptOtp } from './security/otp-encryption.js';
@Injectable()
export class PasswordResetService {
  constructor(private readonly db: PrismaService, private readonly auth: AuthService) {}
  async request(email: string) {
    await this.db.$transaction(async tx => {
      const users = await tx.$queryRaw<{id:string}[]>`SELECT "id" FROM "User" WHERE "email"=${email.trim().toLowerCase()} AND "role"='MEMBRE' AND "accountStatus"='ACTIVE' AND "isActive" AND "emailVerifiedAt" IS NOT NULL FOR UPDATE`;
      if (users.length!==1) return;
      const userId=users[0].id, id=randomUUID(), code=randomInt(1000000).toString().padStart(6,'0');
      const tokenHash=hashEmailCode(userId,code,'RESET_PASSWORD');
      const expiresAt=new Date(Date.now()+600000);
      const rows=await tx.$queryRaw<{id:string}[]>`INSERT INTO "PasswordResetToken" AS existing ("id","userId","tokenHash","expiresAt","createdAt","attempts") VALUES (${id},${userId},${tokenHash},${expiresAt},CURRENT_TIMESTAMP,0) ON CONFLICT ("userId") DO UPDATE SET "id"=EXCLUDED."id","tokenHash"=EXCLUDED."tokenHash","expiresAt"=EXCLUDED."expiresAt","createdAt"=CURRENT_TIMESTAMP,"consumedAt"=NULL,"attempts"=0 WHERE existing."createdAt"<=CURRENT_TIMESTAMP-INTERVAL '5 minutes' RETURNING "id"`;
      if(rows.length!==1)return;
      await tx.emailOutbox.updateMany({where:{userId,purpose:'RESET_PASSWORD',status:{in:['PENDING','PROCESSING']}},data:{status:'CANCELLED',encryptedPayload:null,leaseId:null,processingUntil:null}});
      await tx.emailOutbox.create({data:{id,userId,purpose:'RESET_PASSWORD',tokenHash,expiresAt,encryptedPayload:encryptOtp(code,id,userId,'RESET_PASSWORD')}});
    },{maxWait:5000,timeout:15000});
    return {message:'Si le compte est eligible, un code pourra etre envoye.'};
  }
  async reset(email:string,code:string,password:string) {
    const passwordHash=await this.auth.hashPassword(password);
    const ok=await this.db.$transaction(async tx=>{
      const users=await tx.$queryRaw<{id:string}[]>`SELECT "id" FROM "User" WHERE "email"=${email.trim().toLowerCase()} AND "role"='MEMBRE' AND "accountStatus"='ACTIVE' AND "isActive" AND "emailVerifiedAt" IS NOT NULL FOR UPDATE`;
      if(users.length!==1)return false;
      const userId=users[0].id, hash=hashEmailCode(userId,code,'RESET_PASSWORD');
      const rows=await tx.$queryRaw<{matched:boolean}[]>`UPDATE "PasswordResetToken" SET "attempts"="attempts"+1 WHERE "userId"=${userId} AND "consumedAt" IS NULL AND "expiresAt">CURRENT_TIMESTAMP AND "attempts"<5 RETURNING ("tokenHash"=${hash}) AS matched`;
      if(rows.length!==1||!rows[0].matched)return false;
      const now=new Date();
      await tx.passwordResetToken.update({where:{userId},data:{consumedAt:now}});
      await tx.user.update({where:{id:userId},data:{passwordHash}});
      await tx.refreshSession.updateMany({where:{userId,revokedAt:null},data:{revokedAt:now}});
      await tx.emailOutbox.updateMany({where:{userId,purpose:'RESET_PASSWORD',status:{in:['PENDING','PROCESSING']}},data:{status:'CANCELLED',encryptedPayload:null,leaseId:null,processingUntil:null}});
      return true;
    },{maxWait:5000,timeout:15000});
    if(!ok)throw new UnauthorizedException('Code incorrect, expire ou compte non autorise');
    return {reset:true};
  }
}
