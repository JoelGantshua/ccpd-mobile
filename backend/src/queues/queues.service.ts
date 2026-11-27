import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Queue } from 'bullmq';
import { queueConnection, QUEUE_PREFIX } from './queue-connection.js';
import { REPORTS_QUEUE } from './queue-names.js';

@Injectable()
export class QueuesService implements OnModuleDestroy {
  private readonly logger = new Logger(QueuesService.name);
  private reports?: Queue;
  reportsQueue(): Queue {
    if (!this.reports) {
      const queue = new Queue(REPORTS_QUEUE, {
        prefix: QUEUE_PREFIX, connection: queueConnection(),
        defaultJobOptions: { attempts: 3, backoff: { type: 'exponential', delay: 5000 },
          removeOnComplete: { age: 86400, count: 1000 },
          removeOnFail: { age: 86400, count: 1000 } },
      });
      queue.on('error', () => this.logger.warn('Reports queue connection error'));
      this.reports = queue;
    }
    return this.reports;
  }
  async onModuleDestroy(): Promise<void> {
    if (this.reports) await this.reports.close();
  }
}
