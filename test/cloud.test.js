import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from '../src/cloud/server.js';
test('probe service exposes fixed endpoints and sanitizes log paths',async t=>{
 const logs=[];const server=createServer({version:'test',logger:x=>logs.push(x)});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));const base=`http://127.0.0.1:${server.address().port}`;
 assert.deepEqual(await (await fetch(base+'/health')).json(),{status:'ok',version:'test'});
 const result=await (await fetch(base+'/v1/probe')).json();assert.equal(result.status,'ok');assert.ok(Number.isFinite(Date.parse(result.serverTime)));
 assert.equal((await fetch(base+'/private-token?secret=example')).status,404);assert.equal((await fetch(base+'/health',{method:'POST'})).status,405);assert.ok(logs.every(l=>!l.includes('private-token')&&!l.includes('secret')));
});
