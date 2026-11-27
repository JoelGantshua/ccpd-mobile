import type { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  enqueueEmail,
  type EmailJobData,
} from '../queues/email-queue.js';

export class EmailOutboxDispatcher {
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: Queue<EmailJobData>,
  ) {}

  async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;

    try {
      const now = new Date();

      await this.prisma.emailOutbox.updateMany({
        where: {
          status: { in: ['PENDING', 'PROCESSING'] },
          expiresAt: { lte: now },
        },
        data: {
          status: 'EXPIRED',
          encryptedPayload: null,
          processingUntil: null,
          leaseId: null,
        },
      });

      await this.prisma.emailOutbox.updateMany({
        where: {
          status: 'PROCESSING',
          processingUntil: { lte: now },
          expiresAt: { gt: now },
          attempts: { gte: 3 },
        },
        data: {
          status: 'FAILED',
          encryptedPayload: null,
          processingUntil: null,
          leaseId: null,
        },
      });

      await this.prisma.emailOutbox.updateMany({
        where: {
          status: 'PROCESSING',
          processingUntil: { lte: now },
          expiresAt: { gt: now },
          attempts: { lt: 3 },
        },
        data: {
          status: 'PENDING',
          processingUntil: null,
          leaseId: null,
          nextAttemptAt: now,
        },
      });

      const rows = await this.prisma.emailOutbox.findMany({
        where: {
          status: 'PENDING',
          nextAttemptAt: { lte: now },
          expiresAt: { gt: now },
          attempts: { lt: 3 },
          encryptedPayload: { not: null },
        },
        select: { id: true },
        orderBy: [
          { nextAttemptAt: 'asc' },
          { id: 'asc' },
        ],
        take: 50,
      });

      for (const row of rows) {
        await enqueueEmail(this.queue, row.id);
      }
    } finally {
      this.running = false;
    }
  }
}