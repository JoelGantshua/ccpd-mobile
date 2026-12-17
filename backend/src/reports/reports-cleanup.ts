import { lstat, realpath, readdir, unlink } from 'node:fs/promises';
import { resolve, join } from 'node:path';
const root='D:/ccpd-storage/development';
const age=48*60*60*1000;
const uuid='[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}';
async function directory(path:string){
  const info=await lstat(path);
  if(!info.isDirectory()||info.isSymbolicLink()||resolve(await realpath(path)).toLowerCase()!==resolve(path).toLowerCase())throw new Error('Invalid cleanup directory');
  return path;
}
export async function validateReportDirectories(){
  if(process.env.STORAGE_DRIVER!=='local'||process.env.STORAGE_LOCAL_ROOT!==root)throw new Error('Invalid cleanup configuration');
  await directory(resolve(root,'..'));
  await directory(resolve(root));
  await directory(resolve(root,'reports'));
  await directory(resolve(root,'tmp'));
}
export async function cleanupReports(dryRun:boolean){
  await validateReportDirectories();
  const cutoff=Date.now()-age;
  let kept=0, eligible=0, removed=0, skipped=0, errors=0;
  for(const [name,ext] of [['reports','xlsx'],['tmp','part']] as const){
    const dir=await directory(resolve(root,name));
    const pattern=new RegExp('^'+uuid+'\\.'+ext+'$','i');
    for(const entry of await readdir(dir)){
      if(!pattern.test(entry)){skipped++;continue;}
      const path=join(dir,entry);
      try{
        const info=await lstat(path);
        if(!info.isFile()||info.isSymbolicLink()||info.nlink!==1){skipped++;continue;}
        if(Math.max(info.mtimeMs,info.birthtimeMs)>=cutoff){kept++;continue;}
        eligible++;
        if(!dryRun){await unlink(path);removed++;}
      }catch{errors++;}
    }
  }
  console.log('REPORT CLEANUP',JSON.stringify({dryRun,kept,eligible,removed,skipped,errors}));
}
