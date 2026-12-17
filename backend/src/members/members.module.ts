import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { RedisModule } from '../redis/redis.module.js';
import { MembersController } from './members.controller.js';
import { MembersService } from './members.service.js';
@Module({imports:[AuthModule,PrismaModule,RedisModule],controllers:[MembersController],providers:[MembersService]})
export class MembersModule {}
