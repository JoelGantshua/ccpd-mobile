import { createHash } from 'node:crypto';
import type { AccountStatus } from '../generated/prisma/enums.js';
import { StatisticsCacheService } from '../redis/statistics-cache.service.js';
import { Injectable, BadRequestException, ConflictException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AdminInstitutionService {
  private readonly logger = new Logger(AdminInstitutionService.name);
  constructor(private readonly prisma: PrismaService, private readonly cache: StatisticsCacheService) {}

  private filters(mode: string, provinceId?: string, cursor?: string) {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (provinceId !== undefined && (typeof provinceId !== 'string' || !uuid.test(provinceId))) throw new BadRequestException('Province invalide.');
    const base = provinceId ? { provinceId } : {};
    if (cursor === undefined) return base;
    try {
      if (typeof cursor !== 'string' || cursor.length > 512 || !/^[A-Za-z0-9_-]+$/.test(cursor)) throw new Error();
      const x = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
      if (x.mode !== mode || x.province !== (provinceId ?? '') || typeof x.id !== 'string' || !uuid.test(x.id) || typeof x.date !== 'string') throw new Error();
      const date = new Date(x.date);
      if (date.toISOString() !== x.date) throw new Error();
      return { ...base, createdAt: { lte: date }, OR: [{ createdAt: { lt: date } }, { createdAt: date, id: { gt: x.id as string } }] };
    } catch { throw new BadRequestException('Curseur invalide.'); }
  }

  private result<T extends { id: string; createdAt: Date }>(items: T[], mode: string, provinceId?: string) {
    const hasMore = items.length > 50;
    const rows = items.slice(0, 50);
    const last = rows[rows.length - 1];
    const nextCursor = hasMore ? Buffer.from(JSON.stringify({ mode, province: provinceId ?? '', date: last.createdAt.toISOString(), id: last.id })).toString('base64url') : null;
    return { success: true, items: rows, pagination: { pageSize: 50, hasMore, nextCursor } };
  }

  async members(provinceId?: string, cursor?: string, search?: string, status?: string) {
    if (search !== undefined && (typeof search !== 'string' || search.length > 150 || /[\x00-\x1f\x7f]/.test(search))) throw new BadRequestException('Recherche invalide.');
    const term = (search ?? '').trim();
    if (term && Array.from(term).length < 3) throw new BadRequestException('Saisissez au moins 3 caractères.');
    if (status !== undefined && (typeof status !== 'string' || !['ACTIVE','PENDING_VERIFICATION','UNDER_REVIEW','SUSPENDED','BLOCKED'].includes(status))) throw new BadRequestException('Statut invalide.');
    const mode = 'members:' + createHash('sha256').update(JSON.stringify([term, status ?? ''])).digest('hex');
    const f = this.filters(mode, provinceId, cursor);
    const literal = term.replace(/[\\%_]/g, c => '\\' + c);
    const where = { ...f, role: 'MEMBRE' as const,
      ...(status ? { accountStatus: status as AccountStatus } : {}),
      ...(term ? { AND: [{ OR: [{ fullName: { contains: literal, mode: 'insensitive' as const } }, { email: { contains: literal, mode: 'insensitive' as const } }] }] } : {}),
    };

    const items = await
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          fullName: true,
          email: true,
          accountStatus: true,
          isActive: true,
          emailVerifiedAt: true,
          createdAt: true,
          province: { select: { id: true, name: true } },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        take: 51,
      });

    return this.result(items, mode, provinceId);
  }

  async opinions(provinceId?: string, cursor?: string) {
    const f = this.filters('opinions', provinceId, cursor);

    const items = await
      this.prisma.opinion.findMany({
        where: f,
        select: {
          id: true,
          authorName: true,
          isAnonymous: true,
          content: true,
          status: true,
          createdAt: true,
          province: { select: { id: true, name: true } },
          publication: {
            select: {
              id: true,
              title: true,
              type: true,
              doctrineNumber: true,
              doctrineVersion: true,
            },
          },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        take: 51,
      });

    return this.result(
      items.map(item => ({
        ...item,
        authorName: item.isAnonymous ? null : item.authorName,
      })),
      'opinions',
      provinceId,
    );
  }

  async participations(provinceId?: string, cursor?: string) {
    const f = this.filters('participations', provinceId, cursor);

    const items = await
      this.prisma.participation.findMany({
        where: f,
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          motivation: true,
          gender: true,
          ageGroup: true,
          sector: true,
          professionalCategory: true,
          politicalMandate: true,
          status: true,
          emailVerifiedAt: true,
          createdAt: true,
          province: { select: { id: true, name: true } },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        take: 51,
      });

    return this.result(items, 'participations', provinceId);
  }

  async moderateOpinion(id: string, status: 'APPROVED' | 'REJECTED') {
    const result = await this.prisma.opinion.updateMany({
      where: { id, status: 'PENDING' },
      data: { status },
    });

    if (result.count !== 1) {
      throw new ConflictException('Avis introuvable ou deja traite.');
    }

    await this.cache.invalidate();
    return { success: true, id, status };
  }

  async moderateParticipation(id: string, status: 'APPROVED' | 'REJECTED') {
    const result = await this.prisma.participation.updateMany({
      where: { id, status: 'PENDING' },
      data: { status },
    });

    if (result.count !== 1) {
      throw new ConflictException('Participation introuvable ou deja traitee.');
    }

    await this.cache.invalidate();
    return { success: true, id, status };
  }

  private statisticsFlights = new Map<string, Promise<Awaited<ReturnType<AdminInstitutionService['computeStatistics']>>>>();

  async statistics() {
    const generation = await this.cache.generation();
    const key = generation ?? 'uncached';
    const existing = this.statisticsFlights.get(key);
    if (existing) return existing;
    const flight = this.cachedStatistics(generation);
    this.statisticsFlights.set(key, flight);
    try { return await flight; }
    finally { if (this.statisticsFlights.get(key) === flight) this.statisticsFlights.delete(key); }
  }

  private async cachedStatistics(generation: string | null): Promise<Awaited<ReturnType<AdminInstitutionService['computeStatistics']>>> {
    const raw = generation ? await this.cache.read(generation) : null;
    if (raw) {
      try {
        const value = JSON.parse(raw);
        const keys = ['members', 'activeMembers', 'pendingMembers', 'unverifiedMembers', 'suspendedMembers', 'blockedMembers', 'opinions', 'pendingOpinions', 'approvedOpinions', 'rejectedOpinions', 'participations', 'pendingParticipations', 'approvedParticipations', 'rejectedParticipations'];
        const valid = (x: any) => x && keys.every(k => Number.isSafeInteger(x[k]) && x[k] >= 0) && x.members === x.activeMembers + x.pendingMembers + x.unverifiedMembers + x.suspendedMembers + x.blockedMembers;
        if (value?.success === true && valid(value.global) && valid(value.unassigned) && Array.isArray(value.provinces) && value.provinces.every((p: any) => valid(p) && typeof p.id === 'string' && typeof p.name === 'string')) {
          this.logger.debug('Statistics cache HIT');
          return value;
        }
      } catch { /* Invalid cache: recompute. */ }
    }
    this.logger.debug('Statistics cache MISS');
    const value = await this.computeStatistics();
    if (generation) await this.cache.write(generation, JSON.stringify(value));
    return value;
  }

  private async computeStatistics() {
    const [provinces, members, opinions, participations] = await this.prisma.$transaction([
      this.prisma.province.findMany({
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.user.groupBy({
        by: ['provinceId', 'accountStatus'],
        where: { role: 'MEMBRE' },
        _count: { _all: true },
      }),
      this.prisma.opinion.groupBy({
        by: ['provinceId', 'status'],
        _count: { _all: true },
      }),
      this.prisma.participation.groupBy({
        by: ['provinceId', 'status'],
        _count: { _all: true },
      }),
    ], { isolationLevel: 'RepeatableRead' });

    const sum = (rows: { _count: { _all: number } }[]) =>
      rows.reduce((total, row) => total + row._count._all, 0);

    function summarize(provinceId?: string | null) {
      const matches = (x: { provinceId: string | null }) => provinceId === undefined || x.provinceId === provinceId;
      const m = members.filter(matches);
      const count = (status: string) => sum(m.filter(x => x.accountStatus === status));
      const a = count('ACTIVE'), b = count('UNDER_REVIEW'), c = count('PENDING_VERIFICATION');
      const d = count('SUSPENDED'), e = count('BLOCKED');
      if (sum(m) !== a+b+c+d+e) throw new Error('Invalid member status');
      const o = opinions.filter(x => provinceId === undefined || x.provinceId === provinceId);
      const p = participations.filter(x => provinceId === undefined || x.provinceId === provinceId);

      return {
        members: a + b + c + d + e,
        activeMembers: a,
        pendingMembers: b,
        unverifiedMembers: c,
        suspendedMembers: d,
        blockedMembers: e,
        opinions: sum(o),
        pendingOpinions: sum(o.filter(x => x.status === 'PENDING')),
        approvedOpinions: sum(o.filter(x => x.status === 'APPROVED')),
        rejectedOpinions: sum(o.filter(x => x.status === 'REJECTED')),
        participations: sum(p),
        pendingParticipations: sum(p.filter(x => x.status === 'PENDING')),
        approvedParticipations: sum(p.filter(x => x.status === 'APPROVED')),
        rejectedParticipations: sum(p.filter(x => x.status === 'REJECTED')),
      };
    }

    return {
      success: true,
      global: summarize(),
      provinces: provinces.map(province => ({
        ...province,
        ...summarize(province.id),
      })),
      unassigned: summarize(null),
    };
  }
}
