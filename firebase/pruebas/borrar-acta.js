// Quien creó un acta la borra del todo aunque esté finalizada; nadie más ve el botón. Con el emulador de Firestore.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');const U='http://localhost:8123/';(async()=>{const b=await chromium.launch();
const ctx=async uid=>{const c=await b.newContext({viewport:{width:390,height:820}});await c.addInitScript(u=>{window.UID=u},uid);
await c.route('**/js/config.js*',r=>r.fulfill({contentType:'text/javascript',body:"const APK_ULTIMA=4,NUBE={projectId:'demo-s',apiKey:'x',appId:'x'};"}));await c.route('**/js/firebase.js*',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('/tmp/fb/fbtest.js','utf8')}));
const p=await c.newPage();p.on('pageerror',e=>{console.log('ERR',uid,e.message);process.exitCode=1});return p};const W=ms=>new Promise(s=>setTimeout(s,ms));
const base=async()=>(await (await fetch('http://127.0.0.1:8085/v1/projects/demo-s/databases/(default)/documents/actas',{headers:{authorization:'Bearer owner'}})).json()).documents||[];
const a=await ctx('ana'),o=await ctx('otro');
await a.goto(U+'#acta/5-miguel-yoni');await a.click('[data-a=dadoC]');await a.check('[data-t=directo]');await a.click('[data-a=empieza]');await a.waitForSelector('.nube .vivo');await W(800);
await a.click('.gente li:nth-child(1) button');await a.click('[data-a=mas1][data-k=t]');await a.click('[data-a=cierra]');await a.click('[data-a=acaba]');await W(1200);
const i=(await base())[0].name.split('/').pop(),D=U+'#directo/'+i;
await o.goto(D);await o.waitForSelector('text=Escribir la crónica');assert.equal(await o.locator('[data-a=bor1]').count(),0);
await a.goto(D);await a.click('[data-a=bor1]');await W(200);await a.locator('.borra').scrollIntoViewIfNeeded();await a.screenshot({path:'/tmp/t/b_1.png'});
await a.click('[data-a=bor0]');assert.equal(await a.locator('.borra').count(),0);assert.equal((await base()).length,1);
await a.click('[data-a=bor1]');await a.context().setOffline(true);await a.click('[data-a=bor2]');await a.waitForSelector('text=No se ha podido confirmar',{timeout:16000});assert.equal((await base()).length,1);assert.ok(await a.evaluate(()=>localStorage.getItem('acta:5-miguel-yoni')));
await a.context().setOffline(false);await a.click('[data-a=bor2]');await a.waitForFunction(()=>location.hash==='#acta',null,{timeout:16000});await W(800);
assert.equal((await base()).length,0);assert.equal(await a.evaluate(()=>Object.keys(localStorage).filter(k=>/^(nube|acta):/.test(k)).length),0);assert.equal(await a.locator(`a[href*="${i}"]`).count(),0);
await o.waitForSelector('text=Este partido ya no está');
console.log('bien');await b.close()})().catch(e=>{console.log('FALLO',e.message.slice(0,500));process.exit(1)});
