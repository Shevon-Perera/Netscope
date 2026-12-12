import dns from 'node:dns/promises';
import net from 'node:net';
import { run } from './process.js';
import { observation, latencyStats } from './result.js';
export function validHost(host) {
  return typeof host === 'string' && (net.isIP(host) !== 0 || /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.?$/i.test(host));
}
export function parseLinuxPing(stdout) {
  const counts = stdout.match(/(\d+) packets transmitted,\s*(\d+) (?:packets )?received/);
  if (!counts) return null;
  const sent=Number(counts[1]), received=Number(counts[2]);
  const times = [...stdout.matchAll(/\btime([=<])([\d.]+)\s*ms/g)];
  const samples = times.filter(m=>m[1]==='=').map(m=>Number(m[2]));
  return {sent,received,lossPct:sent ? 100*(sent-received)/sent : null,rtt:latencyStats(samples),censoredSamples:times.filter(m=>m[1]==='<').length};
}
const winPing = '$p=New-Object System.Net.NetworkInformation.Ping; $r=@(1..([int]$env:NS_COUNT) | ForEach-Object { try { $x=$p.Send($env:NS_TARGET,[int]$env:NS_TIMEOUT); [pscustomobject]@{status=$x.Status.ToString();rtt=$x.RoundtripTime} } catch { [pscustomobject]@{status="Error";rtt=$null} } }); $p.Dispose(); ConvertTo-Json -InputObject @($r) -Compress';
export async function ping(host, { count=2, timeout=2000, platform=process.platform, runner=run }={}) {
  const start=Date.now();
  if (!validHost(host)||!Number.isInteger(count)||count<1||count>5||!Number.isInteger(timeout)||timeout<100||timeout>10000) throw new TypeError('Invalid ping parameters');
  let result, evidence;
  if (platform==='win32') {
    result=await runner('powershell.exe',['-NoProfile','-NonInteractive','-Command',winPing],{timeout:count*timeout+10000,env:{NS_TARGET:host,NS_COUNT:String(count),NS_TIMEOUT:String(timeout)}});
    try { const rows=JSON.parse(result.stdout); if (result.ok && Array.isArray(rows) && rows.length===count) {const successes=rows.filter(r=>r.status==='Success'); const errors=rows.filter(r=>r.status==='Error').length; if(errors===0) evidence={sent:count,received:successes.length,lossPct:100*(count-successes.length)/count,rtt:latencyStats(successes.map(r=>r.rtt)),replyStatuses:rows.map(r=>r.status)};} } catch { /* unknown */ }
  } else if(platform==='linux') {
    result=await runner('ping',['-n','-c',String(count),'-W',String(Math.ceil(timeout/1000)),host],{timeout:count*(timeout+1000)+3000,env:{LC_ALL:'C'}});
    if(!result.timedOut) evidence=parseLinuxPing(result.stdout);
  } else return observation('icmp',host,'skip',{},'Unsupported OS',start);
  if(!evidence || evidence.sent===0) return observation('icmp',host,'unknown',{},result.timedOut?'Ping process timed out':'Ping unavailable or output not understood',start);
  return observation('icmp',host,evidence.received>0?'pass':'fail',evidence,evidence.received>0?null:'No echo replies observed; filtering is possible',start);
}
export async function resolveHost(host, timeout=2000, lookup=dns.lookup) {
  const start=Date.now(); let timer;
  if(net.isIP(host)) return observation('dns',host,'skip',{addresses:[host]},'IP literal; no lookup required',start);
  try {
    const rows=await Promise.race([lookup(host,{all:true}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Object.assign(new Error('Lookup deadline exceeded'),{code:'TIMEOUT'})),timeout);})]);
    const addresses=rows.map(r=>r.address); return observation('dns',host,addresses.length?'pass':'fail',{addresses},addresses.length?null:'No addresses returned',start);
  } catch(e) {return observation('dns',host,'fail',{code:e.code??null},'System name lookup failed or timed out',start);} finally {clearTimeout(timer);}
}
export function tcp(host,port,timeout=2000) {
  const start=Date.now(); return new Promise(resolve=>{
    const socket=net.createConnection({host,port}); let finished=false;
    function finish(status,error=null,code=null){if(finished)return;finished=true;clearTimeout(timer);socket.destroy();resolve(observation('tcp',`${host}:${port}`,status,{code},error,start));}
    const timer=setTimeout(()=>finish('fail','Connection deadline exceeded','TIMEOUT'),timeout);
    socket.once('connect',()=>finish('pass')); socket.once('error',e=>finish('fail','TCP connection did not complete',e.code??null));
  });
}
export async function httpProbe(url,timeout=3000,fetcher=fetch) {
  const start=Date.now();
  try {const response=await fetcher(url,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(timeout)}); const status=response.status; await response.body?.cancel(); return observation('http',String(url),status>=200&&status<400?'pass':'fail',{httpStatus:status,responded:true},status>=400?'HTTP endpoint returned an error status':null,start);}
  catch(e){return observation('http',String(url),'fail',{responded:false,code:e.cause?.code??e.name},'HTTP request failed',start);}
}
