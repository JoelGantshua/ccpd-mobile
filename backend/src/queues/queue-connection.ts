export const QUEUE_PREFIX = 'ccpd:dev:bullmq';
export function queueConnection(worker = false) {
  const host = process.env.REDIS_HOST;
  const password = process.env.REDIS_PASSWORD;
  if (process.env.REDIS_ENABLED !== 'true' || host !== 'awake-muskox-135060.upstash.io' || !password || process.env.REDIS_TLS !== 'true' || process.env.REDIS_PORT !== '6379' || process.env.REDIS_KEY_PREFIX !== 'ccpd:dev:') {
    throw new Error('Redis development queue configuration invalid');
  }
  return { host, port: 6379, username: 'default', password,
    tls: { servername: host, rejectUnauthorized: true },
    connectTimeout: 5000, maxRetriesPerRequest: worker ? null : 1,
    enableOfflineQueue: worker,
  };
}
