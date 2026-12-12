import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
for(const root of ['src','test','scripts'])for(const path of readdirSync(root,{recursive:true}).filter(x=>x.endsWith('.js'))){const r=spawnSync(process.execPath,['--check',join(root,path)],{stdio:'inherit'});if(r.status!==0)process.exit(1);}
