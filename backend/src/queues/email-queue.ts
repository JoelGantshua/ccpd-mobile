import { Queue } from 'bullmq';
import {
  queueConnection,
  QUEUE_PREFIX,
} from './queue-connection.js';

export const EMAILS_QUEUE = 'ccpd-emails';
export const EMAIL_JOB_NAME = 'send-verification';

export interface EmailJobData {
  outboxId: string;
}

export function createEmailQueue(): Queue<EmailJobData> {
  const queue = new Queue<EmailJobData>(EMAILS_QUEUE, {
    prefix: QUEUE_PREFIX,
    connection: queueConnection(),
    defaultJobOptions: {
      attempts: 1,
      removeOnComplete: true,
      removeOnFail: true,
    },
  });

  queue.on('error', () => {
    console.warn('Email queue connection error');
  });

  return queue;
}

export async function enqueueEmail(
  queue: Queue<EmailJobData>,
  outboxId: string,
): Promise<void> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(outboxId)) {
    throw new Error('Invalid outbox identifier');
  }

  await queue.add(
    EMAIL_JOB_NAME,
    { outboxId },
    { jobId: outboxId },
  );
}