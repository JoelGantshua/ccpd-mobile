import { StatisticsCacheService } from './statistics-cache.service.js';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RedisService } from './redis.service.js';

@Module({ imports: [ConfigModule], providers: [RedisService, StatisticsCacheService], exports: [RedisService, StatisticsCacheService] })
export class RedisModule {}
