import 'dotenv/config';
import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { Worker } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service.js';
import { VerificationMailService } from '../auth/verification-mail.service.js';
import { createEmailQueue, EMAILS_QUEUE } from '../queues/email-queue.js';
import { queueConnection, QUEUE_PREFIX } from '../queues/queue-connection.js';
import { EmailOutboxDispatcher } from '../emails/email-outbox.dispatcher.js';
import { processEmail } from '../emails/email.processor.js';
async function main() {
  const expected={DATABASE_URL:'ep-polished-bread-bdbeyiz2-pooler.c-8.us-east-2.aws.neon.tech',DIRECT_URL:'ep-polished-bread-bdbeyiz2.c-8.us-east-2.aws.neon.tech'};
  for(const [key,host] of Object.entries(expected)){const u=new URL(process.env[key]??'');if(u.hostname!==host||u.pathname!=='/neondb')throw new Error('Database not allowed');}
  if(process.env.CCPD_EMAIL_WORKER_CONFIRMED!=='development'||process.env.CCPD_EMAIL_SMTP_CONFIRMED!=='development')throw new Error('Worker not confirmed');
  const k=process.env.EMAIL_OUTBOX_KEY??'';if(Buffer.from(k,'base64').length!==32||Buffer.from(k,'base64').toString('base64')!==k)throw new Error('Invalid key');
  const mail=new VerificationMailService();if(!mail.isConfigured())throw new Error('SMTP not configured');
  const connection=queueConnection(true);
  process.env.DB_POOL_MAX='3';
  const db=new PrismaService(new ConfigService());
  const queue=createEmailQueue();
  let worker: Worker|undefined;
  let timer: ReturnType<typeof setInterval>|undefined;
  let tick: Promise<void>|undefined;
  let stopping=false;
  let closing: Promise<void>|undefined;
  function close(){return closing??=(async()=>{stopping=true;if(timer)clearInterval(timer);try{await tick;await worker?.close();}finally{try{await queue.close();}finally{await db.$disconnect();}}})();}
  try {
    await db.$connect();
    const dispatcher=new EmailOutboxDispatcher(db,queue);
    worker=new Worker(EMAILS_QUEUE,job=>processEmail(job,db,(email,code,purpose)=>mail.sendVerificationEmail(email,code,purpose)),{connection,prefix:QUEUE_PREFIX,concurrency:2,autorun:false,limiter:{max:5,duration:60000}});
    worker.on('error',()=>console.error('EMAIL WORKER CONNECTION ERROR'));
    worker.on('failed',()=>console.error('EMAIL JOB FAILED'));
    for(const signal of ['SIGINT','SIGTERM'] as const)process.once(signal,()=>{void close().catch(()=>{process.exitCode=1;});});
    await worker.waitUntilReady();
    if(stopping)return;
    const dispatch=()=>{if(!stopping&&!tick)tick=dispatcher.tick().catch(()=>{console.error('EMAIL DISPATCH ERROR');}).finally(()=>{tick=undefined;});};
    timer=setInterval(dispatch,15000);dispatch();
    console.log('EMAIL WORKER READY');
    await worker.run();
  } finally {await close();}
}
void main().catch(()=>{console.error('EMAIL WORKER STOPPED WITH ERROR');process.exitCode=1;});
