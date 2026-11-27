import { randomUUID } from 'node:crypto';
import type { Job } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service.js';
import { decryptOtp } from '../auth/security/otp-encryption.js';
import { hashEmailCode } from '../auth/security/email-token.js';
import { EMAIL_JOB_NAME } from '../queues/email-queue.js';
export type SendOtp = (recipient: string, code: string, purpose: 'VERIFY_EMAIL' | 'RESET_PASSWORD') => Promise<void>;
export async function processEmail(job: Job, db: PrismaService, send: SendOtp): Promise<void> {
  const id = job.data?.outboxId;
  if (job.name !== EMAIL_JOB_NAME || typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id) || job.id !== id || Object.keys(job.data).length !== 1) throw new Error('Invalid email job');
  const leaseId = randomUUID();
  const now = new Date();
  const claimed = await db.emailOutbox.updateMany({where:{id,status:'PENDING',nextAttemptAt:{lte:now},expiresAt:{gt:now},attempts:{lt:3},encryptedPayload:{not:null}},data:{status:'PROCESSING',leaseId,processingUntil:new Date(now.getTime()+120000),attempts:{increment:1}}});
  if (claimed.count !== 1) return;
  const fence = {id,status:'PROCESSING' as const,leaseId};
  const row = await db.emailOutbox.findFirst({where:fence});
  if (!row) return;
  const finish = async (status:'SENT'|'FAILED'|'EXPIRED'|'CANCELLED') => {
    await db.emailOutbox.updateMany({where:fence,data:{status,encryptedPayload:null,leaseId:null,processingUntil:null,...(status==='SENT'?{sentAt:new Date()}:{})}});
  };
  const user = await db.user.findUnique({where:{id:row.userId},select:{email:true,emailVerifiedAt:true,role:true,accountStatus:true,isActive:true}});
  const reset = row.purpose === 'RESET_PASSWORD';
  const token = reset ? await db.passwordResetToken.findUnique({where:{userId:row.userId}}) : await db.emailVerificationToken.findUnique({where:{userId:row.userId}});
  if (row.expiresAt.getTime()<=Date.now()) {await finish('EXPIRED');return;}
  if (!user || user.role!=='MEMBRE' || (reset ? (user.accountStatus!=='ACTIVE' || !user.isActive || !user.emailVerifiedAt) : (user.accountStatus!=='PENDING_VERIFICATION' || user.isActive || user.emailVerifiedAt)) || !token || token.id!==id || token.tokenHash!==row.tokenHash || token.consumedAt || token.attempts>=5 || token.expiresAt.getTime()<=Date.now()) {await finish('CANCELLED');return;}
  let code: string;
  try {code=decryptOtp(row.encryptedPayload??'',id,row.userId,row.purpose);if(hashEmailCode(row.userId,code,row.purpose)!==row.tokenHash)throw new Error('Invalid hash');}
  catch {await finish('FAILED');return;}
  const live=await db.emailOutbox.findFirst({where:{...fence,expiresAt:{gt:new Date()},processingUntil:{gt:new Date()}},select:{id:true}});
  if (!live) return;
  try {await send(user.email,code,row.purpose);} catch {
    const next=new Date(Date.now()+30000*row.attempts);
    if (row.expiresAt.getTime()<=Date.now()) await finish('EXPIRED');
    else if(row.attempts>=3 || next>=row.expiresAt) await finish('FAILED');
    else await db.emailOutbox.updateMany({where:fence,data:{status:'PENDING',nextAttemptAt:next,leaseId:null,processingUntil:null}});
    return;
  }
  await finish('SENT');
}
