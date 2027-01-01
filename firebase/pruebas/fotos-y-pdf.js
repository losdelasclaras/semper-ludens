// Foto de un jugador, acta guardada a la vista de todos y acta en PDF. Con el emulador de Firestore.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');const U='http://localhost:8123/';(async()=>{const b=await chromium.launch();
const ctx=async uid=>{const c=await b.newContext({viewport:{width:390,height:820}});await c.addInitScript(u=>{window.UID=u},uid);
await c.route('**/js/config.js*',r=>r.fulfill({contentType:'text/javascript',body:"const APK_ULTIMA=4,NUBE={projectId:'demo-s',apiKey:'x',appId:'x'};"}));await c.route('**/js/firebase.js*',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('/tmp/fb/fbtest.js','utf8')}));
const p=await c.newPage();p.on('pageerror',e=>{console.log('ERR',uid,e.message);process.exitCode=1});return p};const W=ms=>new Promise(s=>setTimeout(s,ms)),T=(p,s)=>p.textContent(s),foto=(p,n,f)=>p.screenshot({path:`/tmp/t/f_${n}.png`,fullPage:!!f});
const a=await ctx('ana'),v=await ctx('otro');
await a.goto(U+'#equipos');await a.click('[data-eq=tnt]');await a.click('.plan li:nth-child(1) .cambia');await foto(a,1);
await a.setInputFiles('#ponfoto input[type=file]','web/img/directo/td.jpg');await a.waitForSelector('#ponfoto canvas');await a.fill('#ponfoto [type=range]','2');
const q=await a.locator('#ponfoto canvas').boundingBox();await a.mouse.move(q.x+100,q.y+100);await a.mouse.down();await a.mouse.move(q.x+160,q.y+160);await a.mouse.up();await foto(a,2);
await a.click('[data-fa=guarda]');await a.waitForSelector('#ponfoto',{state:'hidden'});assert.match(await a.getAttribute('.plan li:nth-child(1) img','src'),/^blob:/);await foto(a,3);
await v.goto(U+'#equipos');await v.click('[data-eq=tnt]');await v.waitForSelector('.plan li:nth-child(1) img[src^=blob]');await v.reload();await v.click('[data-eq=tnt]');await v.waitForSelector('.plan li:nth-child(1) img[src^=blob]');
await v.click('.plan li:nth-child(1) .cambia');await v.click('[data-fa=quita]');await a.waitForSelector('.plan li:nth-child(1) img[src^="img/"]');console.log('foto bien');
// Partido corto, guardar y PDF.
await a.goto(U+'#acta/5-tnt-chuster');await a.click('[data-a=dadoC]');await a.click('[data-a=empieza]');
for(const [n,k] of [[1,'t'],[2,'p'],[3,'i']]){await a.click(`.gente li:nth-child(${n}) button`);await a.click(`[data-a=mas1][data-k=${k}]`);if(n===2)await a.selectOption('[data-h=hc]','12');await a.click('[data-a=cierra]');await W(250)}
await a.click('[data-a=acaba]');await W(400);const baja=async(p,b,n)=>{const [d]=await Promise.all([p.waitForEvent('download'),p.click(`[data-a=${b}]`)]);await d.saveAs('/tmp/t/'+n);console.log(d.suggestedFilename())};
await baja(a,'pdfGuarda','a1.pdf');await a.click('[data-a=enviar]');await a.waitForSelector('.enviada');await foto(a,4,1);
await v.goto(U+'#partidos');const par=v.locator('a.par[href^="#directo/"]');await par.first().waitFor();assert.match(await par.first().textContent(),/Ver acta/);await par.first().click();await v.waitForSelector('.estado .fin');assert.equal(await v.locator('text=Corregir el acta').count(),0);await baja(v,'pdfManda','a2.pdf');await foto(v,5,1);
// Corregirla la cambia para todos.
await a.click('[data-a=lado][data-n="0"]');await a.click('.gente li:nth-child(1) button');await a.click('[data-a=mas1][data-k=t]');await a.click('[data-a=cierra]');await v.waitForFunction(()=>/2 – 0/.test(document.querySelector('.cartel').textContent));
await a.goto(U+'#partidos');await a.locator('a.par[href^="#directo/"]').first().click();await a.click('text=Corregir el acta');await a.waitForSelector('.enviada');
console.log('bien');await b.close()})().catch(e=>{console.log('FALLO',e.message);process.exit(1)});
