import { Injectable, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { StatisticsCacheService } from '../redis/statistics-cache.service.js';
import { UpdateMemberProfileDto } from './dto/update-member-profile.dto.js';
import { CreateMemberParticipationDto } from './dto/create-member-participation.dto.js';
const select = {id:true,fullName:true,email:true,role:true,provinceId:true,province:{select:{id:true,name:true}},emailVerifiedAt:true,lastName:true,firstName:true,phone:true,city:true,municipality:true,gender:true,ageGroup:true,sector:true,professionalCategory:true,politicalMandate:true,component:true,institution:true,position:true,electoralInfo:true} as const;
const active = {role:'MEMBRE',isActive:true,accountStatus:'ACTIVE',emailVerifiedAt:{not:null}} as const;
@Injectable()
export class MembersService {
 constructor(private readonly prisma:PrismaService,private readonly cache:StatisticsCacheService) {}
 async profile(id:string) { const user=await this.prisma.user.findFirst({where:{id,...active},select}); if(!user) throw new ForbiddenException(); return user; }
 async update(id:string,dto:UpdateMemberProfileDto) {
  const result=await this.prisma.user.updateMany({where:{id,...active},data:{...dto}});
  if(result.count!==1) throw new ForbiddenException();
  return this.profile(id);
 }
 async create(id:string,dto:CreateMemberParticipationDto) {
  const participation=await this.prisma.$transaction(async tx=>{
   await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${id} FOR UPDATE`;
   const user=await tx.user.findFirst({where:{id,...active},select});
   if(!user || !user.provinceId) throw new ForbiddenException();
   const normalize=(s:string)=>s.trim().normalize('NFC').replace(/\s+/g,' ').toLowerCase();
   if(normalize(dto.signatureName)!==normalize(user.fullName)) throw new BadRequestException('Signature non conforme au compte');
   const signedDate=new Date(dto.signedDate+'T00:00:00.000Z');
   if(!Number.isFinite(signedDate.getTime()) || signedDate.toISOString().slice(0,10)!==dto.signedDate) throw new BadRequestException('Date invalide');
   return tx.participation.create({data:{...dto,motivation:dto.motivation??'',signedDate,userId:id,fullName:user.fullName,email:user.email,provinceId:user.provinceId,emailVerifiedAt:user.emailVerifiedAt,commitmentAcceptedAt:new Date(),status:'PENDING'},select:{id:true,status:true,createdAt:true}});
  });
  await this.cache.invalidate();
  return {success:true,participation};
 }
 async history(id:string) { await this.profile(id); const rows=await this.prisma.participation.findMany({where:{userId:id},orderBy:[{createdAt:'desc'},{id:'asc'}],take:51,select:{id:true,status:true,createdAt:true,updatedAt:true,participationType:true,motivation:true}}); return {items:rows.slice(0,50),hasMore:rows.length>50}; }
}
