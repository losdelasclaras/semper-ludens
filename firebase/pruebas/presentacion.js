// Presentación del partido para quien lo sigue. Con el emulador de Firestore.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');const U='http://localhost:8123/';(async()=>{const b=await chromium.launch();
const ctx=async uid=>{const c=await b.newContext({viewport:{width:390,height:820}});await c.addInitScript(u=>{window.UID=u},uid);
await c.route('**/js/config.js*',r=>r.fulfill({contentType:'text/javascript',body:"const APK_ULTIMA=4,NUBE={projectId:'demo-s',apiKey:'x',appId:'x'};"}));await c.route('**/js/firebase.js*',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('/tmp/fb/fbtest.js','utf8')}));
const p=await c.newPage();p.on('pageerror',e=>{console.log('ERR',uid,e.message);process.exitCode=1});return p};const W=ms=>new Promise(s=>setTimeout(s,ms)),T=(p,s)=>p.textContent(s),foto=(p,n,f)=>p.screenshot({path:`/tmp/t/p_${n}.png`,fullPage:!!f});
const a=await ctx('ana'),v=await ctx('');
await a.goto(U+'#acta/5-tnt-chuster');await a.selectOption('[data-t=cli]','11');for(const s of await a.locator('[data-t=dp]').all())await s.selectOption('7');await a.check('[data-t=directo]');await a.click('[data-a=empieza]');await a.waitForSelector('.nube .vivo');
const clase=()=>v.evaluate(()=>document.querySelector('#canto').hidden?'':document.querySelector('#canto').className);
await v.goto(U);await v.click('#marcador');await v.waitForSelector('#canto.p-vs');await W(1100);await foto(v,1);
await v.click('#canto',{position:{x:195,y:600}});assert.match(await clase(),/p-pub/);await W(2300);assert.match(await T(v,'.p-cifra'),/^\d{1,3}\.000$/);await foto(v,2);
await v.click('#canto',{position:{x:195,y:600}});assert.match(await clase(),/p-cli/);await W(900);await foto(v,3);
await v.click('#canto',{position:{x:195,y:600}});assert.match(await clase(),/p-eq/);await W(900);await foto(v,4);
await v.waitForSelector('#canto.p-jug');await W(700);await foto(v,5);await v.waitForSelector('#canto.p-jug.dos');await W(700);await foto(v,6);
// Un gol durante la presentación espera a que acabe o se salte.
await a.click('.gente li:nth-child(1) button');await a.click('[data-a=mas1][data-k=t]');await a.click('[data-a=cierra]');await W(1500);assert.match(await clase(),/p-/);
await v.click('[data-a=salta]');await v.waitForSelector('#canto.j-t');await v.click('#canto');assert.equal(await clase(),'');
await v.reload();await v.waitForSelector('.estado .vivo');await W(600);assert.equal(await clase(),'');await v.click('[data-a=presenta]');assert.match(await clase(),/p-vs/);await v.click('[data-a=salta]');assert.equal(await clase(),'');
console.log('bien');await b.close()})().catch(e=>{console.log('FALLO',e.message.slice(0,500));process.exit(1)});
