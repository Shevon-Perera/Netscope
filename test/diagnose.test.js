import test from 'node:test';
import assert from 'node:assert/strict';
import {diagnose,findings,targetFromURL} from '../src/core/diagnose.js';
import {observation} from '../src/core/result.js';
import {execFileSync} from 'node:child_process';
test('validates diagnostic target',()=>{for(const x of ['ftp://example.com','http://a:b@example.com','http://example.com/?token=x'])assert.throws(()=>targetFromURL(x));assert.equal(targetFromURL('http://[::1]:8080/').host,'::1');});
test('failed DNS skips dependent probes',async()=>{const report=await diagnose('http://example.com',{deps:{inspect:async()=>({routes:observation('routes','local','pass',{routes:[]})}),resolveHost:async()=>observation('dns','example.com','fail')}});assert.equal(report.results.filter(r=>r.status==='skip').length,3);assert.equal(report.findings[0].code,'NAME_LOOKUP_FAILED');});
test('ICMP failure does not imply offline',()=>{const list=findings([observation('icmp','x','fail'),observation('tcp','x','pass')]);assert.equal(list[0].code,'NO_ECHO');assert.match(list[0].next,/do not conclude/);});
test('CLI inspection emits JSON on current OS',()=>{const r=JSON.parse(execFileSync(process.execPath,['src/cli.js','inspect','--json'],{encoding:'utf8',timeout:30000}));assert.equal(r.platform,process.platform);assert.ok(Array.isArray(r.interfaces));});
