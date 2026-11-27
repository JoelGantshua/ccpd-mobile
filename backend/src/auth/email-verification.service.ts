import { StatisticsCacheService } from '../redis/statistics-cache.service.js';
import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  hashEmailCode,
} from './security/email-token.js';

@Injectable()
export class EmailVerificationService {
  constructor(private readonly prisma: PrismaService, private readonly cache: StatisticsCacheService) {}

  async consumeToken(
    email: string,
    code: string,
  ): Promise<{ verified: true }> {
    if (!/^\d{6}$/.test(code)) {
      throw new BadRequestException('Code invalide');
    }

    const normalizedEmail = email.trim().toLowerCase();

    const result = await this.prisma.$transaction(async (tx) => {
      const users = await tx.$queryRaw<
        Array<{ id: string }>
      >`
        SELECT "id"::text AS id
        FROM "User"
        WHERE LOWER("email") = ${normalizedEmail}
          AND "emailVerifiedAt" IS NULL
          AND "role" = 'MEMBRE'
          AND "accountStatus" = 'PENDING_VERIFICATION'
          AND NOT "isActive"
        FOR UPDATE
      `;

      if (users.length !== 1) return false;

      const userId = users[0].id;
      const codeHash = hashEmailCode(userId, code);

      const rows = await tx.$queryRaw<
        Array<{ matched: boolean }>
      >`
        UPDATE "EmailVerificationToken"
        SET "attempts" = "attempts" + 1
        WHERE "userId" = ${userId}
          AND "consumedAt" IS NULL
          AND "expiresAt" > CURRENT_TIMESTAMP
          AND "attempts" < 5
        RETURNING ("tokenHash" = ${codeHash}) AS matched
      `;

      if (rows.length !== 1 || !rows[0].matched) {
        return false;
      }

      const consumed = await tx.$queryRaw<
        Array<{ userId: string }>
      >`
        UPDATE "EmailVerificationToken"
        SET "consumedAt" = CURRENT_TIMESTAMP
        WHERE "userId" = ${userId}
          AND "consumedAt" IS NULL
        RETURNING "userId"
      `;

      if (consumed.length !== 1) return false;

      const verified = await tx.$queryRaw<
        Array<{ id: string }>
      >`
        UPDATE "User"
        SET
          "emailVerifiedAt" = CURRENT_TIMESTAMP,
          "isActive" = TRUE,
          "accountStatus" = 'ACTIVE',
          "updatedAt" = CURRENT_TIMESTAMP
        WHERE "id" = ${userId}
          AND "emailVerifiedAt" IS NULL
          AND "role" = 'MEMBRE'
          AND "accountStatus" = 'PENDING_VERIFICATION'
          AND NOT "isActive"
        RETURNING "id"::text AS id
      `;

      if (verified.length !== 1) throw new Error('Verification transaction conflict');
      await tx.emailOutbox.updateMany({ where: { userId, purpose: 'VERIFY_EMAIL', status: { in: ['PENDING', 'PROCESSING'] } }, data: { status: 'CANCELLED', encryptedPayload: null, leaseId: null, processingUntil: null } });
      return true;
    }, { maxWait: 5000, timeout: 15000 });

    if (!result) {
      throw new UnauthorizedException(
        'Code incorrect, expire ou nombre de tentatives depasse',
      );
    }

    await this.cache.invalidate();
    return { verified: true };
  }
}
