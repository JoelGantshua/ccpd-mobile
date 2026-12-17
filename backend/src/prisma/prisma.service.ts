
import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '../generated/prisma/client.js';
import { PrismaNeon } from '@prisma/adapter-neon';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(config: ConfigService) {
    const connectionString = config.getOrThrow<string>('DATABASE_URL');
    const integer = (key: string, fallback: number, min: number, max: number) => {
      const raw = config.get<string>(key);
      if (raw === undefined) return fallback;
      if (!/^\d+$/.test(raw)) throw new Error(`Configuration invalide: ${key}`);
      const value = Number(raw);
      if (!Number.isSafeInteger(value) || value < min || value > max) {
        throw new Error(`Configuration hors limites: ${key}`);
      }
      return value;
    };
    const adapter = new PrismaNeon({
      connectionString,
      max: integer('DB_POOL_MAX', 5, 1, 100),
      idleTimeoutMillis: integer('DB_POOL_IDLE_MS', 30000, 1000, 600000),
      connectionTimeoutMillis: integer('DB_POOL_CONNECT_MS', 10000, 1000, 120000),
    });

    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
