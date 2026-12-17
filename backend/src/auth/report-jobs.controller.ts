import { Controller, Get, Post, Body, Param, Req, Header, UseGuards, Inject, StreamableFile, BadRequestException, NotFoundException, ConflictException, GoneException, ServiceUnavailableException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Job } from 'bullmq';
import { JwtAccessGuard } from './jwt-access.guard.js';
import { AdminGuard } from './admin.guard.js';
import { QueuesService } from '../queues/queues.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { REPORT_STORAGE, type ReportStorage } from '../storage/storage.interface.js';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
type Actor={user:{id:string}};
@Controller('admin/reports/jobs')
@UseGuards(JwtAccessGuard,AdminGuard)
export class ReportJobsController {
 constructor(private readonly queues:QueuesService,private readonly prisma:PrismaService,@Inject(REPORT_STORAGE) private readonly storage:ReportStorage){}
 private queue(){
  const expected={DATABASE_URL:'ep-polished-bread-bdbeyiz2-pooler.c-8.us-east-2.aws.neon.tech',DIRECT_URL:'ep-polished-bread-bdbeyiz2.c-8.us-east-2.aws.neon.tech'};
  for(const [key,host] of Object.entries(expected)){const u=new URL(process.env[key]??'');if(u.hostname!==host||u.pathname!=='/neondb')throw new ServiceUnavailableException();}
  return this.queues.reportsQueue();
 }
 private async owned(id:string,owner:string){if(!uuid.test(id))throw new NotFoundException();const job=await this.queue().getJob(id);if(!job||job.name!=='generate'||job.data.ownerId!==owner)throw new NotFoundException();return job;}
 private async view(job:Job){const state=await job.getState();const r=state==='completed'?job.returnvalue:undefined;const expired=!!r&&Date.parse(r.expiresAt)<=Date.now();return {id:job.id,kind:job.data.kind,scope:job.data.scope,state:expired?'expired':state,createdAt:new Date(job.timestamp).toISOString(),progress:typeof job.progress==='object'?job.progress:{rows:0},rows:r?.rows,bytes:r?.bytes,expiresAt:r?.expiresAt};}
 @Post()
 @Header('Cache-Control','private, no-store')
 async create(@Req() req:Actor,@Body() body:unknown){
  if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['kind','scope'].includes(k)))throw new BadRequestException();
  const {kind,scope}=body as Record<string,unknown>;
  if(typeof kind!=='string'||!['all','members','opinions','participations','statistics'].includes(kind)||typeof scope!=='string'||(!['all','unassigned'].includes(scope)&&!uuid.test(scope)))throw new BadRequestException();
  if(!['all','unassigned'].includes(scope)&&!await this.prisma.province.findUnique({where:{id:scope},select:{id:true}}))throw new BadRequestException('Province inconnue');
  const id=randomUUID();const job=await this.queue().add('generate',{ownerId:req.user.id,kind,scope},{jobId:id,deduplication:{id:'owner-'+req.user.id}});
  if(job.id!==id)throw new ConflictException('Un rapport est deja en attente ou en cours');
  return this.view(job);
 }
 @Get()
 @Header('Cache-Control','private, no-store')
 async list(@Req() req:Actor){const jobs=await this.queue().getJobs(['wait','active','delayed','completed','failed'],0,99,false);return {items:await Promise.all(jobs.filter(j=>j.name==='generate'&&j.data.ownerId===req.user.id).map(j=>this.view(j))),limited:true};}
 @Get(':id')
 @Header('Cache-Control','private, no-store')
 async detail(@Req() req:Actor,@Param('id') id:string){return this.view(await this.owned(id,req.user.id));}
 @Get(':id/download')
 @Header('Cache-Control','private, no-store')
 @Header('X-Content-Type-Options','nosniff')
 async download(@Req() req:Actor,@Param('id') id:string){const job=await this.owned(id,req.user.id);if(await job.getState()!=='completed')throw new ConflictException('Rapport indisponible');const r=job.returnvalue;if(!r||typeof r.artifactId!=='string'||!uuid.test(r.artifactId)||!Number.isFinite(Date.parse(r.expiresAt))||Date.parse(r.expiresAt)<=Date.now())throw new GoneException();let stream;try{stream=await this.storage.open(r.artifactId);}catch{throw new GoneException('Fichier indisponible');}return new StreamableFile(stream,{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',disposition:'attachment; filename="CCPD_Rapport.xlsx"'});}
}
