import 'dotenv/config';
import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { Worker } from 'bullmq';
import { open, unlink } from 'node:fs/promises';
import { PrismaService } from '../prisma/prisma.service.js';
import { LocalStorageService } from '../storage/local-storage.service.js';
import { ExcelStreamService } from '../reports/excel-stream.service.js';
import { cleanupReports, validateReportDirectories } from '../reports/reports-cleanup.js';
import { processReport } from '../reports/reports.processor.js';
import { queueConnection, QUEUE_PREFIX } from '../queues/queue-connection.js';
import { REPORTS_QUEUE } from '../queues/queue-names.js';
async function main() {
  const expected={DATABASE_URL:'ep-polished-bread-bdbeyiz2-pooler.c-8.us-east-2.aws.neon.tech',DIRECT_URL:'ep-polished-bread-bdbeyiz2.c-8.us-east-2.aws.neon.tech'};
  for(const [key,host] of Object.entries(expected)){const u=new URL(process.env[key]??'');if(u.hostname!==host||u.pathname!=='/neondb')throw new Error('Database not allowed');}
  if(process.env.CCPD_REPORT_WORKER_CONFIRMED!=='development'||process.env.STORAGE_DRIVER!=='local'||process.env.STORAGE_LOCAL_ROOT!=='D:/ccpd-storage/development')throw new Error('Worker configuration invalid');
  const connection=queueConnection(true);
  const lock='D:/ccpd-storage/development/tmp/reports-worker.lock';
  await validateReportDirectories();
  const handle=await open(lock,'wx');
  let prisma: PrismaService|undefined;
  let worker: Worker|undefined;
  let stopping=false;
  let timer: ReturnType<typeof setInterval>|undefined;
  let cleaning: Promise<void>|undefined;
  let active=false;
  let closing: Promise<void>|undefined;
  function sweep(dryRun=false) {
    if(active||stopping) return Promise.resolve();
    if(!cleaning) cleaning=cleanupReports(dryRun).finally(()=>{cleaning=undefined;});
    return cleaning;
  }
  function close(){
    if(closing)return closing;
    stopping=true;
    if(timer)clearInterval(timer);
    closing=(async()=>{try{await worker?.close();}finally{try{await cleaning;}finally{try{await prisma?.$disconnect();}finally{await handle.close();await unlink(lock);}}}})();
    return closing;
  }
  try {
    const dryRun=process.env.CCPD_REPORT_CLEANUP_DRY_RUN==='true';
    await sweep(dryRun);
    if(dryRun)return;
    process.env.DB_POOL_MAX='2';
    prisma=new PrismaService(new ConfigService());
    await prisma.$connect();
    const db=prisma;
    const generator=new ExcelStreamService(db,new LocalStorageService());
    worker=new Worker(REPORTS_QUEUE,async job=>{active=true;try{await cleaning;return await processReport(job,generator,db);}finally{active=false;}},{connection,prefix:QUEUE_PREFIX,concurrency:1,autorun:false});
    worker.on('error',()=>console.error('REPORT WORKER CONNECTION ERROR'));
    worker.on('completed',()=>console.log('REPORT JOB COMPLETED'));
    worker.on('failed',()=>console.error('REPORT JOB FAILED'));
    for(const signal of ['SIGINT','SIGTERM'] as const)process.once(signal,()=>{void close().catch(()=>{process.exitCode=1;});});
    await worker.waitUntilReady();
    console.log('REPORT WORKER READY');
    if(stopping)return;
    timer=setInterval(()=>{void sweep().catch(()=>console.error('REPORT CLEANUP ERROR'));},3600000);
    await worker.run();
  } finally {await close();}
}
void main().catch(()=>{console.error('REPORT WORKER STOPPED WITH ERROR');process.exitCode=1;});
