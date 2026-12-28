// What Safari on this Mac makes a video frame from. node scripts/sonda.mjs
import { spawn } from 'node:child_process'; import http from 'node:http'; import fs from 'node:fs';
http.createServer((q,r)=>{ r.setHeader('content-type','text/html'); r.end(fs.readFileSync('scripts/sonda.html')); }).listen(3500);
const d=spawn('safaridriver',['-p','4568'],{stdio:'inherit'}); const zz=ms=>new Promise(r=>setTimeout(r,ms)); await zz(3000);
const wd=async(m,p,b)=>{ const r=await fetch('http://localhost:4568'+p,{method:m,headers:{'content-type':'application/json'},body:b?JSON.stringify(b):undefined}); const j=await r.json(); if(j.value?.error) throw new Error(j.value.error+': '+j.value.message); return j.value; };
const s=await wd('POST','/session',{capabilities:{alwaysMatch:{browserName:'Safari'}}}); console.log('Safari',s.capabilities.browserVersion,'macOS',s.capabilities['safari:platformVersion']); const S='/session/'+s.sessionId; await wd('POST',S+'/timeouts',{script:120000,pageLoad:60000});
await wd('POST',S+'/url',{url:'http://localhost:3500/'}); await zz(1500);
const out=await wd('POST',S+'/execute/async',{script:'const done=arguments[0]; window.run().then(done,e=>done({fallo:String(e)}));',args:[]}); for(const [k,v] of Object.entries(out)) console.log(' ',k.padEnd(42),v);
await wd('DELETE',S).catch(()=>{}); d.kill(); process.exit(0);
