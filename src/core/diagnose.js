import { inspect } from '../collectors/network.js';
import { ping, resolveHost, tcp, httpProbe, validHost } from './probes.js';
import { observation } from './result.js';
export function targetFromURL(input) {
  const url=new URL(input);
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash) throw new TypeError('Use an HTTP(S) URL without credentials, query or fragment');
  const host=url.hostname.replace(/^\[|\]$/g,'');
  if(!validHost(host)) throw new TypeError('Invalid host');
  return {url,host,port:Number(url.port|| (url.protocol==='https:'?443:80))};
}
export function findings(results) {
  const get=t=>results.find(r=>r.test===t);
  const dns=get('dns'), tcp=get('tcp'), http=get('http'), icmp=get('icmp'); const out=[];
  if(dns?.status==='fail')out.push({code:'NAME_LOOKUP_FAILED',summary:'System name resolution failed; destination reachability is not established.',next:'Check configured resolver, domain spelling and independent IP connectivity.'});
  if(icmp?.status==='fail')out.push({code:'NO_ECHO',summary:'No ICMP echo reply observed. Filtering, loss or unreachability are possible.',next:'Compare TCP and HTTP results; do not conclude the host is offline.'});
  if(tcp?.status==='fail')out.push({code:'TCP_FAILED',summary:'TCP connection did not complete.',next:'Inspect destination port, service listener, firewall and route.'});
  if(http?.status==='fail')out.push({code:'HTTP_FAILED',summary:http.evidence.responded?'HTTP endpoint responded with an error status.':'HTTP exchange did not complete.',next:http.evidence.responded?'Check application or proxy logs.':'Inspect TLS, service configuration and connectivity.'});
  if(results.some(r=>r.test==='gateway-icmp'&&r.status==='fail'))out.push({code:'GATEWAY_NO_ECHO',summary:'A configured default gateway did not return ICMP echo replies; forwarding may still work.',next:'Compare external connectivity and inspect the selected route.'});
  if(results.some(r=>r.status==='unknown'))out.push({code:'INCOMPLETE_EVIDENCE',summary:'Some checks could not be performed reliably.',next:'Review tool availability and rerun from the intended environment.'});
  if(!out.length)out.push({code:'NO_FAILURE_OBSERVED',summary:'No failure observed in the completed checks; this is not proof of overall network health.',next:'Repeat during the reported incident if intermittent.'});
  return out;
}
export async function diagnose(input, {timeout=2000,count=2,deps={inspect,ping,resolveHost,tcp,httpProbe}}={}) {
  const {url,host,port}=targetFromURL(input);
  const local=await deps.inspect(); const results=[local.routes];
  // Test every distinct configured default IPv4 gateway, up to two; no best-route inference.
  const gateways=[...new Set((local.routes.evidence.routes??[]).filter(r=>r.destination==='0.0.0.0/0'&&r.gateway&&validHost(r.gateway)).map(r=>r.gateway))].slice(0,2);
  for(const gateway of gateways){const r=await deps.ping(gateway,{count,timeout});results.push({...r,test:'gateway-icmp'});}
  const resolved=await deps.resolveHost(host,timeout);results.push(resolved);
  if(resolved.status==='fail'){
    for(const name of ['icmp','tcp','http'])results.push(observation(name,host,'skip',{},'Name lookup failed; dependent checks skipped'));
  }else{
    results.push(await deps.ping(host,{count,timeout}));
    results.push(await deps.tcp(host,port,timeout));
    results.push(await deps.httpProbe(url,timeout));
  }
  return {schemaVersion:1,target:String(url),collectedAt:new Date().toISOString(),local,results,findings:findings(results)};
}
