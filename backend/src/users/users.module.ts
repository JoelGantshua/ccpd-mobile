import { RedisModule } from '../redis/redis.module.js';

import { Module } from '@nestjs/common';
import { UsersService } from './users.service.js';

@Module({
  imports: [RedisModule],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
