import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client?: Redis;
  private stopping = false;
  constructor(private readonly config: ConfigService) {}

  onModuleInit(): void {
    if (this.config.get<string>('REDIS_ENABLED') !== 'true') {
      this.logger.log('Redis disabled');
      return;
    }
    const host = this.config.get<string>('REDIS_HOST');
    const password = this.config.get<string>('REDIS_PASSWORD');
    if (host !== 'awake-muskox-135060.upstash.io' || !password ||
        this.config.get<string>('REDIS_TLS') !== 'true' ||
        this.config.get<string>('REDIS_PORT') !== '6379' ||
        this.config.get<string>('REDIS_KEY_PREFIX') !== 'ccpd:dev:') {
      this.logger.warn('Redis configuration invalid; cache disabled');
      return;
    }
    const client = new Redis({
      host, port: 6379, username: 'default', password,
      tls: { servername: host, rejectUnauthorized: true },
      keyPrefix: 'ccpd:dev:', lazyConnect: true,
      connectTimeout: 5000, commandTimeout: 1500,
      enableOfflineQueue: false, maxRetriesPerRequest: 0,
      retryStrategy: (attempt: number) => this.stopping ? null : Math.min(1000 * 2 ** Math.min(attempt, 5), 30000),
    });
    this.client = client;
    client.on('error', () => this.logger.warn('Redis connection error'));
    client.on('ready', () => this.logger.log('Redis TLS ready'));
    void client.connect().catch(() => this.logger.warn('Redis initial connection failed'));
  }

  isReady(): boolean { return this.client?.status === 'ready'; }

  async get(key: string): Promise<string | null> {
    if (!this.isReady()) return null;
    try { return await this.client!.get(key); } catch { return null; }
  }

  async set(key: string, value: string, ttlSeconds: number): Promise<boolean> {
    if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds < 1 || !this.isReady()) return false;
    try { return await this.client!.set(key, value, 'EX', ttlSeconds) === 'OK'; } catch { return false; }
  }

  async del(key: string): Promise<boolean> {
    if (!this.isReady()) return false;
    try { await this.client!.del(key); return true; } catch { return false; }
  }

  async rateLimit(key: string, ttl: number, limit: number, block: number, nonce: string): Promise<unknown> {
    if (!this.isReady()) throw new Error('Redis unavailable');
    return this.client!.eval(`
      local t = redis.call('TIME')
      local now = tonumber(t[1])*1000 + math.floor(tonumber(t[2])/1000)
      local ttl, limit, block = tonumber(ARGV[1]), tonumber(ARGV[2]), tonumber(ARGV[3])
      local raw = redis.call('GET', KEYS[1])
      local s = raw and cjson.decode(raw) or {hits={}, untilAt=0}
      if s.untilAt > now then return {#s.hits, math.ceil(ttl/1000), 1, math.ceil((s.untilAt-now)/1000)} end
      if s.untilAt > 0 then s = {hits={}, untilAt=0} end
      local hits = {}
      for _, h in ipairs(s.hits) do if h > now-ttl then table.insert(hits,h) end end
      if #hits >= limit then
        s.untilAt = now+block
        s.hits = hits
        redis.call('SET',KEYS[1],cjson.encode(s),'PX',math.max(ttl,block))
        return {#hits+1,math.ceil(ttl/1000),1,math.ceil(block/1000)}
      end
      table.insert(hits,now)
      s.hits=hits
      redis.call('SET',KEYS[1],cjson.encode(s),'PX',ttl)
      return {#hits,math.ceil(ttl/1000),0,0}
    `, 1, key, ttl, limit, block, nonce);
  }

  async statisticsGeneration(candidate: string): Promise<string | null> {
    if (!this.isReady()) return null;
    try {
      const value = await this.client!.eval(`
        local value = redis.call('GET', KEYS[1])
        if value then return value end
        redis.call('SET', KEYS[1], ARGV[1], 'EX', 120)
        return ARGV[1]
      `, 1, 'institution:statistics:generation:v2', candidate);
      return typeof value === 'string' && /^[0-9a-f-]{36}$/.test(value) ? value : null;
    } catch { return null; }
  }

  onModuleDestroy(): void {
    this.stopping = true;
    this.client?.disconnect();
    this.client = undefined;
  }
}
