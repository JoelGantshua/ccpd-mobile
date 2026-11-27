import { randomUUID } from 'node:crypto';
import type { Job } from 'bullmq';
import { ExcelStreamService } from './excel-stream.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export async function processReport(job: Job, generator: ExcelStreamService, prisma: PrismaService) {
  const {ownerId,kind,scope}=job.data ?? {};
  if(job.name!=='generate' || typeof ownerId!=='string' || !uuid.test(ownerId) || !['all','members','opinions','participations','statistics'].includes(kind) || typeof scope!=='string' || !(['all','unassigned'].includes(scope)||uuid.test(scope))) throw new Error('Invalid report job');
  const owner=await prisma.user.findUnique({where:{id:ownerId},select:{role:true,isActive:true,emailVerifiedAt:true}});
  if(!owner || owner.role!=='ADMIN' || !owner.isActive || !owner.emailVerifiedAt) throw new Error('Report authorization denied');
  const artifactId=randomUUID();
  const result=await generator.generate(artifactId,kind,scope,async rows=>{await job.updateProgress({rows});});
  return {artifactId,rows:result.rows,bytes:result.bytes,expiresAt:new Date(Date.now()+86400000).toISOString()};
}
