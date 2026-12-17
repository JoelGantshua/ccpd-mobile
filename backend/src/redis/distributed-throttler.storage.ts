import { createHash, randomUUID } from 'node:crypto';
import { Logger, type ExecutionContext } from '@nestjs/common';
import { ThrottlerStorageService, type ThrottlerStorage } from '@nestjs/throttler';
import { RedisService } from './redis.service.js';

const sensitive = new Set(['AuthController-login','AuthController-register','AuthController-verifyEmail','AuthController-resendVerification','AuthController-refresh','AuthController-forgotPassword','AuthController-resetPassword']);
export function rateKey(context: ExecutionContext, tracker: string, name: string): string {
  const controller = context.getClass().name;
  const route = `${controller}-${context.getHandler().name}`;
  const req = context.switchToHttp().getRequest<{method: string}>();
  const shared = sensitive.has(route) || (req.method === 'POST' && ['AvisController','ParticipationsController'].includes(controller));
  const hash = createHash('sha256').update(`${route}-${name}-${tracker}`).digest('hex');
  return `${shared ? 'shared' : 'local'}:${hash}`;
}
export class DistributedThrottlerStorage implements ThrottlerStorage {
  private readonly local = new ThrottlerStorageService();
  private readonly logger = new Logger(DistributedThrottlerStorage.name);
  private nextWarning = 0;
  constructor(private readonly redis: RedisService) {}
  async increment(key: string, ttl: number, limit: number, blockDuration: number, name: string) {
    const local = await this.local.increment(key, ttl, limit, blockDuration, name);
    if (!key.startsWith('shared:')) return local;
    try {
      const x = await this.redis.rateLimit(`rate:v1:${key}`, ttl, limit, blockDuration, randomUUID());
      if (!Array.isArray(x) || x.length !== 4 || !x.every(v => Number.isSafeInteger(v) && v >= 0) || ![0,1].includes(x[2])) throw new Error('Invalid rate record');
      return { totalHits: Math.max(local.totalHits,x[0]), timeToExpire: Math.max(local.timeToExpire,x[1]), isBlocked: local.isBlocked || x[2] === 1, timeToBlockExpire: Math.max(0,local.timeToBlockExpire,x[3]) };
    } catch {
      if (Date.now() >= this.nextWarning) { this.nextWarning = Date.now()+60000; this.logger.warn('Distributed rate limit unavailable; local protection active'); }
      return local;
    }
  }
  onApplicationShutdown() { this.local.onApplicationShutdown(); }
}
