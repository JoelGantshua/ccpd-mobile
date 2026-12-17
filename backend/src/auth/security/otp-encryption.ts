import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
function key(): Buffer {
  const k = process.env.EMAIL_OUTBOX_KEY ?? '';
  const b = Buffer.from(k, 'base64');
  if (b.length !== 32 || b.toString('base64') !== k) throw new Error('Invalid outbox key');
  return b;
}
function aad(id: string, userId: string, purpose: 'VERIFY_EMAIL' | 'RESET_PASSWORD' = 'VERIFY_EMAIL'): Buffer {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuid.test(id) || !uuid.test(userId)) throw new Error('Invalid outbox identity');
  return Buffer.from(JSON.stringify([purpose === 'RESET_PASSWORD' ? 'ccpd-reset-otp-v1' : 'ccpd-email-otp-v1', id, userId]), 'utf8');
}
export function encryptOtp(code: string, id: string, userId: string, purpose: 'VERIFY_EMAIL' | 'RESET_PASSWORD' = 'VERIFY_EMAIL'): string {
  if (!/^\d{6}$/.test(code)) throw new Error('Invalid OTP');
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  cipher.setAAD(aad(id, userId, purpose));
  const data = Buffer.concat([cipher.update(code, 'utf8'), cipher.final()]);
  return 'v1.' + Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64url');
}
export function decryptOtp(payload: string, id: string, userId: string, purpose: 'VERIFY_EMAIL' | 'RESET_PASSWORD' = 'VERIFY_EMAIL'): string {
  if (!/^v1\.[A-Za-z0-9_-]{46}$/.test(payload)) throw new Error('Invalid OTP payload');
  const b = Buffer.from(payload.slice(3), 'base64url');
  if (b.length !== 34 || b.toString('base64url') !== payload.slice(3)) throw new Error('Invalid OTP payload');
  const decipher = createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12));
  decipher.setAAD(aad(id, userId, purpose));
  decipher.setAuthTag(b.subarray(12, 28));
  const code = Buffer.concat([decipher.update(b.subarray(28)), decipher.final()]).toString('utf8');
  if (!/^\d{6}$/.test(code)) throw new Error('Invalid OTP');
  return code;
}
