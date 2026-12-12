import test from 'node:test';
import assert from 'node:assert/strict';
import { interfaces, linuxRoutes, windowsRoutes, routes } from '../src/collectors/network.js';
import { latencyStats, observation } from '../src/core/result.js';
test('normalizes Linux route and Windows singleton', () => {
  assert.deepEqual(linuxRoutes([{dst:'default',gateway:'192.0.2.1',dev:'eth0',metric:10}])[0], {destination:'0.0.0.0/0',gateway:'192.0.2.1',interface:'eth0',metric:10,interfaceMetric:null});
  assert.equal(windowsRoutes({DestinationPrefix:'0.0.0.0/0',NextHop:'192.0.2.1',InterfaceAlias:'Ethernet',RouteMetric:5,InterfaceMetric:20})[0].gateway,'192.0.2.1');
});
test('normalizes address-bearing interfaces', () => assert.equal(interfaces({eth0:[{address:'192.0.2.2',family:'IPv4',internal:false} ]})[0].name,'eth0'));
test('collector errors are unknown and invalid JSON does not crash', async()=>{
  assert.equal((await routes('linux',async()=>({ok:false,code:'ENOENT'}))).status,'unknown');
  assert.equal((await routes('win32',async()=>({ok:true,stdout:'bad'}))).status,'unknown');
  assert.equal((await routes('darwin')).status,'skip');
});
test('latency stats validate measurements',()=>{
  assert.deepEqual(latencyStats([20,30,40]),{count:3,minMs:20,maxMs:40,avgMs:30});
  assert.equal(latencyStats([]).avgMs,null); assert.equal(latencyStats([0]).avgMs,0);
  for(const value of [[-1],['2'],[NaN],[Infinity],null]) assert.throws(()=>latencyStats(value));
});
test('result contract records status and timestamp',()=>{
  const r=observation('dns','example.com','unknown'); assert.equal(r.status,'unknown'); assert.ok(Number.isFinite(Date.parse(r.observedAt))); assert.throws(()=>observation('x','y','bad'));
});
