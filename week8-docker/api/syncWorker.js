import Redis from 'ioredis';
import { Queue, Worker } from 'bullmq';
import { createServer } from 'node:http';

const connection = new Redis({
  host: process.env.REDIS_HOST || 'redis',
  port: Number(process.env.REDIS_PORT || 6379),
  maxRetriesPerRequest: null
});

const mock = createServer((req, res) => {
  res.writeHead(500, {'Content-Type': 'application/json'});
  res.end(JSON.stringify({error: 'Simulated RESO outage'}));
});

await new Promise((resolve, reject) => {
  mock.once('error', reject);
  mock.listen(3099, '127.0.0.1', resolve);
});

export const syncQueue = new Queue('mls-sync-queue', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {type: 'exponential', delay: 2000},
    removeOnComplete: 50,
    removeOnFail: false
  }
});

const worker = new Worker('mls-sync-queue', async job => {
  console.log(JSON.stringify({
    event: 'sync-attempt',
    jobId: job.id,
    attempt: job.attemptsMade + 1,
    time: Date.now()
  }));

  const response = await fetch(
    'http://127.0.0.1:3099/reso',
    {signal: AbortSignal.timeout(5000)}
  );

  if (!response.ok) {
    throw new Error('RESO HTTP ' + response.status);
  }
}, {connection});

worker.on('failed', (job, error) => {
  console.log(JSON.stringify({
    event: 'sync-failed',
    jobId: job?.id,
    attemptsMade: job?.attemptsMade,
    reason: error.message,
    time: Date.now()
  }));
});

worker.on('error', error => {
  console.error('Sync worker error:', error.message);
});
