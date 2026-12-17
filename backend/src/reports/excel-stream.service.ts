import { Injectable, Inject } from '@nestjs/common';
import ExcelJS from 'exceljs';
import { PassThrough } from 'node:stream';
import { PrismaService } from '../prisma/prisma.service.js';
import { REPORT_STORAGE, type ReportStorage } from '../storage/storage.interface.js';
const kinds = ['all','members','opinions','participations','statistics'];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cap = 1000000;
const batch = 1000;
@Injectable()
export class ExcelStreamService {
 constructor(private readonly prisma: PrismaService, @Inject(REPORT_STORAGE) private readonly storage: ReportStorage) {}
 async generate(id: string, kind: string, scope: string, progress: (rows: number) => Promise<void> = async () => {}) {
  if (!uuid.test(id) || !kinds.includes(kind) || (scope !== 'all' && scope !== 'unassigned' && !uuid.test(scope))) throw new Error('Invalid report parameters');
  const provinces = await this.prisma.province.findMany({select:{id:true,name:true},orderBy:{name:'asc'}});
  if(scope !== 'all' && scope !== 'unassigned' && !provinces.some(p=>p.id===scope)) throw new Error('Unknown province');
  const groups = [...provinces.map(p=>({id:p.id as string|null,name:p.name})),{id:null,name:'Sans province'}].filter(p=>scope==='all'||(scope==='unassigned'?p.id===null:p.id===scope));
  const cutoff = new Date();
  const stream = new PassThrough();
  const saving = this.storage.save(id,stream);
  void saving.catch(e=>stream.destroy(e));
  let rows=0;
  const w = new ExcelJS.stream.xlsx.WorkbookWriter({stream,useStyles:false,useSharedStrings:false});
  const state=(s:string)=>({PENDING:'En attente',APPROVED:'Approuvé',REJECTED:'Rejeté'} as Record<string,string>)[s]??s;
  const date=(d:Date)=>d.toISOString();
  const text=(s:string)=>{if(s.length>32767)throw new Error('Excel cell limit exceeded');return s;};
  function sheet(name:string, headers:string[]) {const s=w.addWorksheet(name);s.addRow(headers).commit();return s;}
  const advance=async(n:number)=>{rows+=n;if(rows>cap)throw new Error('Report row limit exceeded');await progress(rows);};
  try {
   const meta=sheet('Informations',['Paramètre','Valeur']);meta.addRow(['Début UTC',date(cutoff)]).commit();meta.addRow(['Cohérence','Lecture progressive; modifications concurrentes possibles']).commit();meta.commit();
   if(kind==='all'||kind==='statistics'){
    const s=sheet('Synthèse',['Province','Inscrits','Actifs','À examiner','Non vérifiés','Suspendus','Bloqués','Avis','Avis en attente','Avis approuvés','Avis rejetés','Participations','Demandes en attente','Demandes approuvées','Demandes rejetées']);
    const total=Array<number>(14).fill(0);
    for(const g of groups){
     const base={provinceId:g.id,createdAt:{lte:cutoff}};
     const counts=await this.prisma.$transaction([
      this.prisma.user.count({where:{...base,role:'MEMBRE',accountStatus:'ACTIVE'}}),
      this.prisma.user.count({where:{...base,role:'MEMBRE',accountStatus:'UNDER_REVIEW'}}),
      this.prisma.user.count({where:{...base,role:'MEMBRE',accountStatus:'PENDING_VERIFICATION'}}),
      this.prisma.user.count({where:{...base,role:'MEMBRE',accountStatus:'SUSPENDED'}}),
      this.prisma.user.count({where:{...base,role:'MEMBRE',accountStatus:'BLOCKED'}}),
      this.prisma.opinion.groupBy({by:['status'],where:base,_count:{_all:true}}),
      this.prisma.participation.groupBy({by:['status'],where:{provinceId:g.id??{in:[]},createdAt:{lte:cutoff}},_count:{_all:true}})
     ],{isolationLevel:'RepeatableRead'});
     const [a,b,c,d,e,o,p]=counts;
     const count=(v:typeof o|typeof p,status:string)=>v.find(x=>x.status===status)?._count._all??0;
     const values=[a+b+c+d+e,a,b,c,d,e,o.reduce((n,x)=>n+x._count._all,0),count(o,'PENDING'),count(o,'APPROVED'),count(o,'REJECTED'),p.reduce((n,x)=>n+x._count._all,0),count(p,'PENDING'),count(p,'APPROVED'),count(p,'REJECTED')];
     values.forEach((v,i)=>total[i]+=v);s.addRow([g.name,...values]).commit();
    }s.addRow(['Total',...total]).commit();s.commit();
   }
   if(kind==='all'||kind==='members'){
    const s=sheet('Membres',['Province','Nom','Email','Statut','Inscription UTC']);
    for(const g of groups){let cursor: {createdAt:Date;id:string}|undefined;
     while(true){const page=await this.prisma.user.findMany({where:{role:'MEMBRE',provinceId:g.id,createdAt:{lte:cutoff},...(cursor?{OR:[{createdAt:{lt:cursor.createdAt}},{createdAt:cursor.createdAt,id:{gt:cursor.id}}]}:{})},orderBy:[{createdAt:'desc'},{id:'asc'}],take:batch,select:{id:true,createdAt:true,fullName:true,email:true,accountStatus:true}});
      await advance(page.length);for(const x of page)s.addRow([g.name,text(x.fullName),text(x.email),({PENDING_VERIFICATION:'Non vérifié',UNDER_REVIEW:'À examiner',ACTIVE:'Actif',SUSPENDED:'Suspendu',BLOCKED:'Bloqué'} as Record<string,string>)[x.accountStatus??'']??'Statut inconnu',date(x.createdAt)]).commit();if(page.length<batch)break;cursor=page[page.length-1];
     }
    }s.commit();
   }
   if(kind==='all'||kind==='opinions'){
    const s=sheet('Avis',['Province','Auteur','Publication','Version','Contenu','Statut','Date UTC']);
    for(const g of groups){let cursor:{createdAt:Date;id:string}|undefined;
     while(true){const page=await this.prisma.opinion.findMany({where:{provinceId:g.id,createdAt:{lte:cutoff},...(cursor?{OR:[{createdAt:{lt:cursor.createdAt}},{createdAt:cursor.createdAt,id:{gt:cursor.id}}]}:{})},orderBy:[{createdAt:'desc'},{id:'asc'}],take:batch,select:{id:true,createdAt:true,authorName:true,isAnonymous:true,content:true,status:true,publication:{select:{title:true,doctrineVersion:true}}}});
      await advance(page.length);for(const x of page)s.addRow([g.name,x.isAnonymous?'Anonyme':text(x.authorName??'Non renseigné'),text(x.publication?.title??'Non associée'),text(x.publication?.doctrineVersion??''),text(x.content),state(x.status),date(x.createdAt)]).commit();if(page.length<batch)break;cursor=page[page.length-1];
     }
    }s.commit();
   }
   if(kind==='all'||kind==='participations'){
    const s=sheet('Participations',['Province','Nom','Email','Téléphone','Motivation','Statut','Email vérifié','Date UTC','Sexe','Tranche d’âge','Secteur d’activité','Catégorie professionnelle','Mandat politique']);
    for(const g of groups){if(g.id===null)continue;let cursor:{createdAt:Date;id:string}|undefined;
     while(true){const page=await this.prisma.participation.findMany({where:{provinceId:g.id,createdAt:{lte:cutoff},...(cursor?{OR:[{createdAt:{lt:cursor.createdAt}},{createdAt:cursor.createdAt,id:{gt:cursor.id}}]}:{})},orderBy:[{createdAt:'desc'},{id:'asc'}],take:batch,select:{id:true,createdAt:true,fullName:true,email:true,phone:true,motivation:true,gender:true,ageGroup:true,sector:true,professionalCategory:true,politicalMandate:true,status:true,emailVerifiedAt:true}});
      await advance(page.length);for(const x of page)s.addRow([g.name,text(x.fullName),text(x.email),text(x.phone??''),text(x.motivation),state(x.status),x.emailVerifiedAt?'Oui':'Non',date(x.createdAt),text(x.gender??''),text(x.ageGroup??''),text(x.sector??''),text(x.professionalCategory??''),text(x.politicalMandate??'')]).commit();if(page.length<batch)break;cursor=page[page.length-1];
     }
    }s.commit();
   }
   await w.commit();const bytes=await saving;return {rows,bytes};
  }catch(e){stream.destroy();await saving.catch(()=>{});throw e;}
 }
}
