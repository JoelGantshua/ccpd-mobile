import type { AccountStatus, AccountAuditAction } from '../generated/prisma/client.js';
import { StatisticsCacheService } from '../redis/statistics-cache.service.js';

import {
    BadRequestException,
    Injectable,
    ForbiddenException,
    ConflictException,
    NotFoundException,
  } from '@nestjs/common';
  
  import { PrismaService } from '../prisma/prisma.service.js';
  
  @Injectable()
  export class AdminMembersService {
    constructor(
      private readonly prisma: PrismaService, private readonly cache: StatisticsCacheService
    ) {}
  
    private readonly publicFields = {
      id: true,
      fullName: true,
      email: true,
      role: true,
      provinceId: true,
      isActive: true,
      accountStatus: true,
      emailVerifiedAt: true,
      createdAt: true,
    } as const;
  
    // Membres ayant vérifié leur adresse e-mail,
    // mais dont le compte n'est pas encore activé.
    async findPending() {
      return this.prisma.user.findMany({
        where: {
          role: 'MEMBRE',
          isActive: false,
          accountStatus: 'UNDER_REVIEW',
          emailVerifiedAt: {
            not: null,
          },
        },
        select: this.publicFields,
        orderBy: {
          createdAt: 'asc',
        },
        take: 100,
      });
    }
  
    async approveMember(id: string, actorId: string, reason: string) {
      return this.change(id, actorId, 'APPROVE', reason);
    }

    async change(id: string, actorId: string, action: AccountAuditAction, reason: string) {
      if (typeof reason !== 'string' || Array.from(reason.trim()).length < 5 || Array.from(reason.trim()).length > 1000 || reason.includes('\0')) {
        throw new BadRequestException('Motif obligatoire (5 a 1000 caracteres)');
      }
      if (id === actorId) throw new ForbiddenException();
      const result = await this.prisma.$transaction(async tx => {
        const actors = await tx.$queryRaw<Array<{id: string}>>`SELECT "id" FROM "User" WHERE "id" = ${actorId} AND "role" = 'ADMIN' AND "isActive" AND "emailVerifiedAt" IS NOT NULL FOR SHARE`;
        if (actors.length !== 1) throw new ForbiddenException();
        const rows = await tx.$queryRaw<Array<{accountStatus: AccountStatus; emailVerifiedAt: Date | null}>>`SELECT "accountStatus"::text AS "accountStatus", "emailVerifiedAt" FROM "User" WHERE "id" = ${id} AND "role" = 'MEMBRE' FOR UPDATE`;
        if (rows.length !== 1) throw new NotFoundException('Membre introuvable');
        const previousStatus = rows[0].accountStatus;
        let newStatus: AccountStatus = previousStatus;
        switch (action) {
          case 'APPROVE':
            if (previousStatus !== 'UNDER_REVIEW') throw new ConflictException();
            newStatus = 'ACTIVE'; break;
          case 'SUSPEND':
            if (previousStatus !== 'ACTIVE') throw new ConflictException();
            newStatus = 'SUSPENDED'; break;
          case 'BLOCK':
            if (previousStatus === 'BLOCKED') throw new ConflictException();
            newStatus = 'BLOCKED'; break;
          case 'REACTIVATE':
            if (previousStatus !== 'SUSPENDED' && previousStatus !== 'BLOCKED') throw new ConflictException();
            if (!rows[0].emailVerifiedAt) newStatus = 'PENDING_VERIFICATION';
            else if (previousStatus === 'BLOCKED') {
              const last = await tx.accountStatusAudit.findFirst({where:{userId:id,action:'BLOCK'},orderBy:[{createdAt:'desc'},{id:'desc'}],select:{previousStatus:true}});
              newStatus = !last || last.previousStatus === 'UNDER_REVIEW' ? 'UNDER_REVIEW' : 'ACTIVE';
            } else newStatus = 'ACTIVE';
            break;
          case 'REVOKE_SESSIONS':
            if (previousStatus !== 'ACTIVE') throw new ConflictException();
            break;
          default: throw new BadRequestException();
        }
        const now = new Date();
        if (newStatus !== previousStatus) await tx.user.update({where:{id},data:{accountStatus:newStatus,isActive:newStatus === 'ACTIVE'}});
        const revoked = await tx.refreshSession.updateMany({where:{userId:id,revokedAt:null},data:{revokedAt:now}});
        if (action === 'BLOCK' || action === 'SUSPEND') {
          await tx.passwordResetToken.updateMany({where:{userId:id,consumedAt:null},data:{consumedAt:now}});
          await tx.emailVerificationToken.updateMany({where:{userId:id,consumedAt:null},data:{consumedAt:now}});
          await tx.emailOutbox.updateMany({where:{userId:id,status:{in:['PENDING','PROCESSING']}},data:{status:'CANCELLED',encryptedPayload:null,leaseId:null,processingUntil:null}});
        }
        await tx.accountStatusAudit.create({data:{userId:id,actorId,previousStatus,newStatus,action,reason:reason.trim(),revokedSessions:revoked.count}});
        return tx.user.findUniqueOrThrow({where:{id},select:this.publicFields});
      }, {maxWait:5000,timeout:30000});
      await this.cache.invalidate();
      return result;
    }

    async history(id: string) {
      const member = await this.prisma.user.findFirst({where:{id,role:'MEMBRE'},select:{id:true}});
      if (!member) throw new NotFoundException();
      return this.prisma.accountStatusAudit.findMany({where:{userId:id},orderBy:[{createdAt:'desc'},{id:'desc'}],take:100});
    }
  }
