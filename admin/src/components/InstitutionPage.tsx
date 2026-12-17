import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { adminApi } from '../services/auth'

type Mode = 'members' | 'opinions' | 'participations'
type Counts = { members:number; activeMembers:number; pendingMembers:number; unverifiedMembers:number; suspendedMembers:number; blockedMembers:number; opinions:number; pendingOpinions:number; approvedOpinions:number; rejectedOpinions:number; participations:number; pendingParticipations:number; approvedParticipations:number; rejectedParticipations:number }
type Province = { id:string; name:string }
type Stats = { global:Counts; provinces:(Province & Counts)[]; unassigned:Counts }
type AccountStatus = "PENDING_VERIFICATION" | "UNDER_REVIEW" | "ACTIVE" | "SUSPENDED" | "BLOCKED"
type MemberAction = "approve" | "suspend" | "block" | "reactivate" | "revoke-sessions"
type Audit = {id:string; actorId:string; previousStatus:AccountStatus; newStatus:AccountStatus; action:string; reason:string; revokedSessions:number; createdAt:string}
const memberLabels:Record<AccountStatus,string> = {PENDING_VERIFICATION:"Non vérifié",UNDER_REVIEW:"À examiner",ACTIVE:"Actif",SUSPENDED:"Suspendu",BLOCKED:"Bloqué"}
const actionLabels:Record<MemberAction,string> = {approve:"Activer",suspend:"Suspendre",block:"Bloquer",reactivate:"Réactiver", "revoke-sessions":"Révoquer les sessions"}
const participationProfileFields = [
  ['gender', 'Sexe'],
  ['ageGroup', 'Tranche d’âge'],
  ['sector', 'Secteur d’activité'],
  ['professionalCategory', 'Catégorie professionnelle'],
  ['politicalMandate', 'Mandat politique'],
] as const

type Item = { accountStatus?:AccountStatus; id:string; fullName?:string; email?:string; phone?:string|null; isActive?:boolean; emailVerifiedAt?:string|null; authorName?:string|null; isAnonymous?:boolean; content?:string; motivation?:string; gender?:string|null; ageGroup?:string|null; sector?:string|null; professionalCategory?:string|null; politicalMandate?:string|null;  status?:string; createdAt:string; province:Province|null; publication?:{title:string; doctrineVersion:string|null}|null }
type Result = { items:Item[]; pagination:{pageSize:number;hasMore:boolean;nextCursor:string|null} }
const titles = {members:'Gestion des membres',opinions:'Modération des avis',participations:'Gestion des participations'}
const panel='rounded-xl border border-slate-200 bg-white p-5'
const btn='rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-100 disabled:opacity-40'
const field='rounded-lg border border-slate-300 bg-white px-3 py-2'
const message=(e:unknown)=>e instanceof Error?e.message:'Erreur inattendue.'
const status=(x:Item,mode:Mode)=>mode==='members' ? (x.accountStatus?memberLabels[x.accountStatus]:'Inconnu') : (({PENDING:'En attente',APPROVED:'Approuvé',REJECTED:'Rejeté'} as Record<string,string>)[x.status??'']??'Inconnu')
const date=(s:string)=>new Date(s).toLocaleString('fr-FR')
function useStats(revision:number){
 const [data,setData]=useState<Stats|null>(null),[error,setError]=useState('')
 useEffect(()=>{let alive=true;setError('');adminApi<Stats>('/admin/statistics').then(x=>{if(alive)setData(x)}).catch(e=>{if(alive){setData(null);setError(message(e))}});return()=>{alive=false}},[revision])
 return {data,error}
}
export function InstitutionOverview({provincesOnly=false}:{provincesOnly?:boolean}){
 const [revision,setRevision]=useState(0)
 const {data,error}=useStats(revision)
 return <div className="space-y-5"><div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-bold">{provincesOnly?'Gestion provinciale':'Vue générale'}</h1><button className={btn} onClick={()=>setRevision(x=>x+1)}>Actualiser</button></div>
 {error&&<p role="alert" className="text-red-700">{error}</p>}
 {!data&&!error&&<p>Chargement des statistiques…</p>}
 {data&&<>{!provincesOnly&&<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[['Membres inscrits',data.global.members],['Actifs',data.global.activeMembers],['À examiner',data.global.pendingMembers],['Non vérifiés',data.global.unverifiedMembers],['Suspendus',data.global.suspendedMembers],['Bloqués',data.global.blockedMembers],['Avis en attente',data.global.pendingOpinions],['Participations en attente',data.global.pendingParticipations]].map(([label,value])=><div key={label} className={panel}><p className="text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold text-[#0A2545]">{value}</p></div>)}</div>}
 <div className={panel}><h2 className="mb-4 text-lg font-semibold">Répartition provinciale</h2><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b">{['Province','Inscrits','Actifs','À examiner','Non vérifiés','Suspendus','Bloqués','Avis','Participations'].map(x=><th className="p-3" key={x}>{x}</th>)}</tr></thead><tbody>{[...data.provinces,{id:'',name:'Sans province',...data.unassigned}].map(p=><tr key={p.name} className="border-b"><td className="p-3 font-medium">{p.name}</td>{[p.members,p.activeMembers,p.pendingMembers,p.unverifiedMembers,p.suspendedMembers,p.blockedMembers,p.opinions,p.participations].map((n,i)=><td key={i} className="p-3">{p.id&&[0,7,8].includes(i)?<Link className="text-blue-800 underline" to={`/${i===0?'membres':i===7?'avis':'participations'}?provinceId=${encodeURIComponent(p.id)}`}>{n}</Link>:n}</td>)}</tr>)}<tr className="font-bold"><td className="p-3">Total</td>{[data.global.members,data.global.activeMembers,data.global.pendingMembers,data.global.unverifiedMembers,data.global.suspendedMembers,data.global.blockedMembers,data.global.opinions,data.global.participations].map((n,i)=><td key={i} className="p-3">{n}</td>)}</tr></tbody></table></div></div>
 <div className={panel}><h2 className="font-semibold mb-4">Avis par province</h2>{[...data.provinces,{id:'',name:'Sans province',...data.unassigned}].map(p=><div key={p.name} className="mb-3 grid grid-cols-[110px_1fr_35px] items-center gap-3 text-sm"><span>{p.name}</span><div className="h-3 rounded bg-slate-100"><div className="h-3 rounded bg-[#0A2545]" style={{width:`${100*p.opinions/Math.max(1,data.global.opinions)}%`}}/></div><span>{p.opinions}</span></div>)}</div></>}
 </div>
}
export function InstitutionList({mode}:{mode:Mode}){
 const [params,setParams]=useSearchParams()
 const province=params.get('provinceId')??''
 return <InstitutionCursorList key={`${mode}:${province}`} mode={mode} province={province} changeProvince={value=>setParams(value?{provinceId:value}:{})}/>
}

function InstitutionCursorList({mode,province,changeProvince}:{mode:Mode;province:string;changeProvince:(value:string)=>void}){
 const [history,setHistory]=useState<string[]>([''])
 const page=history.length
 const cursor=history[page-1]
 const [revision,setRevision]=useState(0),[search,setSearch]=useState(''),[filter,setFilter]=useState(''),[data,setData]=useState<Result|null>(null),[error,setError]=useState(''),[actionError,setActionError]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true)
 const [term,setTerm]=useState('')
 const waiting=mode==='members'&&search.trim()!==term
 useEffect(()=>{if(mode!=='members')return;const timer=window.setTimeout(()=>{setHistory(['']);setTerm(search.trim())},350);return()=>window.clearTimeout(timer)},[search,mode])
 const [provinces,setProvinces]=useState<Province[]>([]),[provinceError,setProvinceError]=useState('')
 useEffect(()=>{let live=true;adminApi<Province[]|{data:Province[]}|{value:Province[]}>('/api/v1/provinces').then(x=>{const items=Array.isArray(x)?x:'data' in x?x.data:x.value;if(!Array.isArray(items)||items.some(p=>!p||typeof p.id!=='string'||typeof p.name!=='string'))throw new Error('Liste des provinces invalide');if(live)setProvinces(items)}).catch(e=>{if(live)setProvinceError(message(e))});return()=>{live=false}},[])
 useEffect(()=>{let alive=true;setLoading(true);setData(null);setError('');const q=new URLSearchParams();if(cursor)q.set('cursor',cursor);if(province)q.set('provinceId',province);if(mode==='members'){if(term&&Array.from(term).length<3){setLoading(false);return}if(term)q.set('search',term);if(filter)q.set('status',filter)}adminApi<Result>(`/admin/${mode}?${q}`).then(x=>{if(alive)setData(x)}).catch(e=>{if(alive)setError(message(e))}).finally(()=>{if(alive)setLoading(false)});return()=>{alive=false}},[mode,province,cursor,revision,term,filter])
 const rows=waiting?[]:mode==='members'?(data?.items??[]):(data?.items??[]).filter(x=>{const hay=[x.fullName,x.email,x.isAnonymous?'Anonyme':x.authorName,x.content,x.motivation,x.publication?.title,x.province?.name].join(' ').toLocaleLowerCase('fr');return hay.includes(search.toLocaleLowerCase('fr'))&&(!filter||status(x,mode)===filter)})
 const [audit,setAudit]=useState<{id:string;name:string;rows:Audit[]}|null>(null)
 async function showAudit(x:Item){
  if(busy)return;setBusy(true);setActionError('');setAudit(null)
  try{const rows=await adminApi<Audit[]>(`/admin/members/${x.id}/audit`);setAudit({id:x.id,name:x.fullName??x.id,rows})}catch(e){setActionError(message(e))}finally{setBusy(false)}
 }
 async function memberAct(x:Item,action:MemberAction){
  if(busy)return
  const raw=window.prompt(`${actionLabels[action]} : ${x.fullName}\nMotif obligatoire (5 à 1000 caractères).`)
  if(raw===null)return
  const reason=raw.trim();if(Array.from(reason).length<5||Array.from(reason).length>1000||reason.includes('\0')){setActionError('Motif invalide.');return}
  if(!window.confirm(`Confirmer : ${actionLabels[action]} — ${x.fullName} ?`))return
  setBusy(true);setActionError('');setAudit(null)
  try{await adminApi(`/admin/members/${x.id}/${action}`,{method:'PATCH',body:JSON.stringify({reason})})}catch(e){setActionError(message(e))}finally{setRevision(v=>v+1);setBusy(false)}
 }
 async function act(x:Item,action:'approve'|'reject'){
  if(busy||!window.confirm(action==='approve'?'Confirmer cette approbation ?':'Confirmer ce rejet ?'))return
  setBusy(true);setActionError('');try{await adminApi(`/admin/${mode}/${x.id}/${action}`,{method:'PATCH'});setRevision(v=>v+1)}catch(e){setActionError(message(e));setRevision(v=>v+1)}finally{setBusy(false)}
 }
 return <div className="space-y-5"><h1 className="text-3xl font-bold">{titles[mode]}</h1><div className={panel}><div className="flex flex-wrap gap-3"><select aria-label="Province" className={field} value={province} disabled={busy} onChange={e=>changeProvince(e.target.value)}><option value="">Toutes les provinces</option>{provinces.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><input className={field} aria-label={mode==='members'?'Recherche globale':'Recherche sur cette page'} placeholder={mode==='members'?'Nom ou e-mail (3 caractères)':'Rechercher sur cette page'} maxLength={150} disabled={busy} value={search} onChange={e=>setSearch(e.target.value)}/><select className={field} aria-label="Statut" value={filter} disabled={busy} onChange={e=>{if(mode==='members')setHistory(['']);setFilter(e.target.value)}}><option value="">{mode==='members'?'Tous les statuts':'Tous les statuts (page)'}</option>{mode==='members'?Object.entries(memberLabels).map(([k,v])=><option key={k} value={k}>{v}</option>):['En attente','Approuvé','Rejeté'].map(x=><option key={x}>{x}</option>)}</select><button className={btn} disabled={busy||loading} onClick={()=>setRevision(x=>x+1)}>Actualiser</button></div><p className="mt-3 text-sm text-slate-500">{data?.items.length??0} chargés · {rows.length} affichés sur cette page</p></div>
 {provinceError&&<p role="alert">Provinces : {provinceError}</p>}{error&&<p role="alert" className="text-red-700">{error}</p>}{actionError&&<p role="alert" className="text-red-700">{actionError}</p>}{(loading||waiting)&&<p>Chargement…</p>}{mode==='members'&&term&&Array.from(term).length<3&&!waiting&&<p>Saisissez au moins 3 caractères.</p>}{!loading&&!waiting&&!error&&!rows.length&&!(mode==='members'&&term&&Array.from(term).length<3)&&<p>Aucun résultat sur cette page.</p>}
 {rows.map(x=><article key={x.id} className={panel}><div className="flex flex-wrap justify-between gap-2"><h2 className="font-semibold text-lg">{mode==='opinions'?(x.isAnonymous?'Anonyme':x.authorName||'Auteur non renseigné'):x.fullName}</h2><span className="rounded bg-slate-100 px-3 py-1 text-sm">{status(x,mode)}</span></div><p className="text-sm text-slate-500">{x.province?.name??'Sans province'} · {date(x.createdAt)}</p>{mode!=='opinions'&&<p className="mt-2 break-all">{x.email}{x.phone?` · ${x.phone}`:''}</p>}{mode==='opinions'&&<p className="mt-3 text-sm font-medium">Publication : {x.publication?.title??'Non associée'} {x.publication?.doctrineVersion??''}</p>}{(x.content||x.motivation)&&<p className="mt-3 whitespace-pre-wrap break-words">{x.content||x.motivation}</p>}{mode==='participations'&&<details className="mt-3 text-sm">
   <summary className="cursor-pointer font-medium">Détails de la demande</summary>
   <dl className="mt-3 grid gap-2 sm:grid-cols-2">
     <div><dt className="font-medium">Référence</dt><dd className="break-all">{x.id}</dd></div>
     {participationProfileFields.map(([key,label])=>(
       <div key={key}>
         <dt className="font-medium">{label}</dt>
         <dd className="break-words">{x[key]?.trim() || 'Non renseigné'}</dd>
       </div>
     ))}
   </dl>
 </details>}{mode==='participations'&&<p className="mt-2 text-sm">Email : {x.emailVerifiedAt?'vérifié':'non vérifié'}</p>}{mode==='members'&&<div className="mt-4 flex flex-wrap gap-2">{(x.accountStatus==='ACTIVE'?['suspend','block','revoke-sessions']:x.accountStatus==='UNDER_REVIEW'?['approve','block']:x.accountStatus==='SUSPENDED'?['reactivate','block']:x.accountStatus==='BLOCKED'?['reactivate']:x.accountStatus==='PENDING_VERIFICATION'?['block']:[]).map(a=><button key={a} className={`${btn} ${a==='block'||a==='suspend'?'text-red-700':''}`} disabled={busy||loading} onClick={()=>void memberAct(x,a as MemberAction)}>{actionLabels[a as MemberAction]}</button>)}<button className={btn} disabled={busy||loading} onClick={()=>void showAudit(x)}>Historique</button></div>}{(mode!=='members'&&x.status==='PENDING')&&<div className="mt-4 flex gap-2"><button className={btn} disabled={busy||loading} onClick={()=>void act(x,'approve')}>Approuver</button>{<button className={`${btn} text-red-700`} disabled={busy||loading} onClick={()=>void act(x,'reject')}>Rejeter</button>}</div>}</article>)}
 {audit&&<section className={panel}><div className="flex justify-between gap-3"><h2 className="font-semibold">Historique — {audit.name}</h2><button className={btn} onClick={()=>setAudit(null)}>Fermer</button></div><p className="text-sm text-slate-500">100 dernières opérations au maximum</p>{!audit.rows.length&&<p>Aucune opération enregistrée.</p>}{audit.rows.map(a=><div key={a.id} className="border-b py-3 text-sm"><p className="font-medium">{a.action} · {date(a.createdAt)}</p><p>{memberLabels[a.previousStatus]} → {memberLabels[a.newStatus]} · Sessions révoquées : {a.revokedSessions}</p><p className="whitespace-pre-wrap break-words">{a.reason}</p><p className="break-all text-slate-500">Administrateur : {a.actorId}</p></div>)}</section>}
 <div className="flex items-center justify-between"><button className={btn} disabled={busy||loading||waiting||page<=1} onClick={()=>setHistory(x=>x.slice(0,-1))}>Précédent</button><span>Page {page}</span><button className={btn} disabled={busy||loading||waiting||!data?.pagination.hasMore||!data.pagination.nextCursor} onClick={()=>{const next=data?.pagination.nextCursor;if(next)setHistory(x=>[...x,next])}}>Suivant</button></div></div>
}
