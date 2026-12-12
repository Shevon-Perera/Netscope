import http from 'node:http';
import {pathToFileURL} from 'node:url';
export function createServer({version=process.env.NETSCOPE_VERSION??'development', logger=console.log}={}) {
  const server=http.createServer({requestTimeout:5000,headersTimeout:5000,maxHeaderSize:8192},(req,res)=>{
    const started=Date.now();
    const path=req.url?.split('?')[0];
    let status=200, body;
    if(req.method!=='GET'){status=405;body={error:'method_not_allowed'};res.setHeader('Allow','GET');}
    else if(path==='/health'){body={status:'ok',version};}
    else if(path==='/v1/probe'){body={status:'ok',version,serverTime:new Date().toISOString()};}
    else {status=404;body={error:'not_found'};}
    res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Connection':'close'});
    res.end(JSON.stringify(body));
    logger(JSON.stringify({event:'http_request',route:path==='/health'||path==='/v1/probe'?path:'other',status,durationMs:Date.now()-started}));
  });
  server.keepAliveTimeout=1000;
  server.maxRequestsPerSocket=10;
  return server;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const port=Number(process.env.PORT??8080), host=process.env.HOST??'127.0.0.1';
  if(!Number.isInteger(port)||port<1||port>65535)throw new Error('Invalid PORT');
  const server=createServer();server.listen(port,host,()=>console.log(JSON.stringify({event:'listening',host,port})));
  for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>{server.close(()=>process.exit(0));setTimeout(()=>process.exit(1),5000).unref();});
}
