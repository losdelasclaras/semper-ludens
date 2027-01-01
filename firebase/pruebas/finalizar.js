// Iniciar y finalizar un partido: clima, público, MVP, tesorería, fama, subidas y «Finalizado» durante un día. Con el emulador de Firestore.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');const U='http://localhost:8123/';(async()=>{const b=await chromium.launch();
const ctx=async(uid,mas=0)=>{const c=await b.newContext({viewport:{width:390,height:820}});await c.addInitScript(([u,m])=>{window.UID=u;if(m){const n=Date.now.bind(Date);Date.now=()=>n()+m}},[uid,mas]);
await c.route('**/js/config.js*',r=>r.fulfill({contentType:'text/javascript',body:"const APK_ULTIMA=4,NUBE={projectId:'demo-s',apiKey:'x',appId:'x'};"}));await c.route('**/js/firebase.js*',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('/tmp/fb/fbtest.js','utf8')}));
const p=await c.newPage();p.on('pageerror',e=>{console.log('ERR',uid,e.message);process.exitCode=1});return p};const W=ms=>new Promise(s=>setTimeout(s,ms)),T=(p,s)=>p.textContent(s);
const a=await ctx('ana'),v=await ctx(''),foto=(p,n,f=false)=>p.screenshot({path:`/tmp/t/f_${n}.png`,fullPage:f});
await a.goto(U+'#acta/5-tnt-chuster');await a.waitForSelector('[data-a=empieza]');assert.equal(await a.evaluate(()=>Object.keys(localStorage).filter(k=>/^acta/.test(k)).length),0);
await a.click('[data-a=empieza]');assert.match(await T(a,'#dichoI'),/Falta/);
await a.selectOption('[data-t=cli]','12');await a.selectOption('[data-t=dp][data-e="0"]','12');await a.selectOption('[data-t=dp][data-e="1"]','2');await foto(a,1,true);console.log(await T(a,'.paso1:nth-of-type(2) .sale'));
await a.check('[data-t=directo]');await a.click('[data-a=empieza]');await a.waitForSelector('.nube .vivo');await foto(a,2);
await v.goto(U);await v.waitForSelector('#marcador .vivo');assert.match(await T(v,'#marcador'),/Ventisca/);await foto(v,3);await v.click('#marcador');await v.waitForSelector('.c4');
await a.click('.clima button');await a.selectOption('#ventana [data-t=cli]','11');await v.waitForSelector('.c3');await foto(v,4);
for(let i=0;i<3;i++){await a.click('.gente li:nth-child(1) button');await a.click('[data-a=mas1][data-k=t]');await a.click('[data-a=cierra]')}
await a.click('[data-a=acaba]');await a.waitForSelector('.cierre');assert.equal(await a.locator('[role=tab]').count(),3);
await a.locator('.cierre').nth(0).locator('.cands button').nth(0).click();await a.locator('.cierre').nth(0).locator('[data-a=sortea]').click();
for(let i=0;i<3;i++)await a.locator('.cierre').nth(1).locator('.cands button').nth(i).click();await a.locator('.cierre').nth(1).locator('[data-a=sortea]').click();assert.equal(await a.locator('[data-a=quitaM]').count(),2);
await a.selectOption('[data-t=dt][data-e="0"]','4');await a.selectOption('[data-t=dt][data-e="1"]','6');await a.selectOption('[data-t=df][data-e="0"]','18');await a.selectOption('[data-t=df][data-e="1"]','2');
const s=()=>a.evaluate(()=>{const x=JSON.parse(localStorage.getItem('acta:5-tnt-chuster'));return x.e.map(q=>[q.fama,q.rec,q.ffi,q.ff])});const r=await s();console.log(JSON.stringify(r));
const [f0]=r[0];assert.equal(r[0][1],(4+f0+1)*10);assert.equal(r[1][1],60);assert.equal(r[0][3],r[0][2]+1);assert.equal(r[1][3],r[1][2]-1);
for(let k;k=await a.locator('[data-a=dadoS].sec').count();)await a.locator('[data-a=dadoS].sec').first().click();console.log('subidas:',await a.locator('[data-sube]').count());for(let i=0;i<await a.locator('[data-sube]').count();i++)await a.locator('[data-sube]').nth(i).fill('Placar');await a.locator('#masDatos summary').click();await foto(a,5,true);console.log('repaso:',await a.locator('#repaso li').allTextContents());
await W(900);assert.match(await T(v,'.estado'),/Finalizado/);
await a.click('[data-a=enviar]');await a.waitForSelector('.enviada');await W(500);const h=await ctx('');await h.goto(U);await h.waitForSelector('#marcador .fin');assert.equal(await h.locator('.vivo').count(),0);await foto(h,6);
const t=await ctx('',25*3600e3);await t.goto(U);await t.waitForSelector('#marcador');await W(1500);assert.equal(await t.locator('#marcador .fin').count(),0);
await a.goto(U+'#acta');await a.waitForFunction(()=>/Partidos finalizados/.test(document.querySelector('#enNube')?.textContent));await W(200);assert.ok(!/Empezadas/.test(await T(a,'#main')));await foto(a,7,true);
// Conceder: las ganancias y el MVP van al rival.
await a.click('#enNube a');await a.click('[data-a=corrige]');await a.waitForSelector('.cierre');await a.selectOption('[data-c=conc]','1');await a.selectOption('[data-t=dt][data-e="0"]','3');const c=await s();console.log('concede:',JSON.stringify(c));assert.equal(c[0][1],0);assert.equal(c[0][3],c[0][2]-1);assert.ok(c[1][1]>100);assert.equal(await a.locator('[data-a=quitaM]').count(),1);assert.ok(await a.locator('.cands').count());
console.log('bien');await b.close()})().catch(e=>{console.log('FALLO',e.message.slice(0,600));process.exit(1)})
