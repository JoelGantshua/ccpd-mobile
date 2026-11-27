import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from '../users/users.service.js';
import { StatisticsCacheService } from '../redis/statistics-cache.service.js';
import { AuthService } from './auth.service.js';
import type { RegisterDto } from './dto/register.dto.js';
import { generateEmailVerificationCode } from './security/email-token.js';
import { encryptOtp } from './security/otp-encryption.js';

@Injectable()
export class EmailOutboxService {
  constructor(private readonly prisma: PrismaService, private readonly users: UsersService,
    private readonly auth: AuthService, private readonly cache: StatisticsCacheService) {}

  private async issue(tx: Prisma.TransactionClient, userId: string): Promise<boolean> {
    const users = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id" FROM "User" WHERE "id" = ${userId}
        AND "emailVerifiedAt" IS NULL AND "role" = 'MEMBRE' AND "accountStatus" = 'PENDING_VERIFICATION' AND NOT "isActive" FOR UPDATE`;
    if (users.length !== 1) return false;
    const generated = generateEmailVerificationCode(userId);
    const id = randomUUID();
    const rows = await tx.$queryRaw<Array<{ id: string }>>`
      INSERT INTO "EmailVerificationToken" AS existing
        ("id", "userId", "tokenHash", "expiresAt", "createdAt", "attempts")
      VALUES (${id}, ${userId}, ${generated.codeHash}, ${generated.expiresAt}, CURRENT_TIMESTAMP, 0)
      ON CONFLICT ("userId") DO UPDATE SET
        "id" = EXCLUDED."id", "tokenHash" = EXCLUDED."tokenHash", "expiresAt" = EXCLUDED."expiresAt",
        "consumedAt" = NULL, "createdAt" = CURRENT_TIMESTAMP, "attempts" = 0
      WHERE existing."createdAt" <= CURRENT_TIMESTAMP - INTERVAL '5 minutes'
      RETURNING "id"`;
    if (rows.length !== 1) return false;
    await tx.emailOutbox.updateMany({ where: { userId, purpose: 'VERIFY_EMAIL', status: { in: ['PENDING', 'PROCESSING'] } },
      data: { status: 'CANCELLED', encryptedPayload: null, processingUntil: null, leaseId: null } });
    await tx.emailOutbox.create({ data: { id, userId, tokenHash: generated.codeHash,
      expiresAt: generated.expiresAt, encryptedPayload: encryptOtp(generated.code, id, userId) } });
    return true;
  }

  async registerMember(dto: RegisterDto) {
    const passwordHash = await this.auth.hashPassword(dto.password);
    const member = await this.prisma.$transaction(async tx => {
      const member = await this.users.createMember({ fullName: dto.fullName, email: dto.email,
        passwordHash, provinceId: dto.provinceId }, tx);
      if (!await this.issue(tx, member.id)) throw new HttpException('Verification indisponible', HttpStatus.CONFLICT);
      return member;
    }, { maxWait: 5000, timeout: 15000 });
    await this.cache.invalidate();
    return member;
  }

  async resend(email: string): Promise<void> {
    await this.prisma.$transaction(async tx => {
      const user = await tx.user.findUnique({ where: { email: email.trim().toLowerCase() }, select: { id: true } });
      if (user) await this.issue(tx, user.id);
    }, { maxWait: 5000, timeout: 15000 });
  }
}
