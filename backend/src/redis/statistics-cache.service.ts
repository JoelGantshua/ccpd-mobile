import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { RedisService } from './redis.service.js';

@Injectable()
export class StatisticsCacheService {
  private readonly logger = new Logger(StatisticsCacheService.name);
  constructor(private readonly redis: RedisService) {}
  generation() { return this.redis.statisticsGeneration(randomUUID()); }
  read(generation: string) { return this.redis.get(`institution:statistics:v3:${generation}`); }
  write(generation: string, value: string) { return this.redis.set(`institution:statistics:v3:${generation}`, value, 60); }
  async invalidate(): Promise<void> {
    const ok = await this.redis.set('institution:statistics:generation:v2', randomUUID(), 120);
    if (ok) this.logger.debug('Statistics cache INVALIDATED');
    else this.logger.warn('Statistics cache invalidation unavailable; TTL fallback');
  }
}
