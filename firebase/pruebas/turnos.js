// Turno y jugadas sueltas: se apuntan, llegan al directo, se quitan y no cuentan para el acta. Con el emulador de Firestore.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');const U='http://localhost:8123/';(async()=>{const b=await chromium.launch();
const ctx=async uid=>{const c=await b.newContext({viewport:{width:390,height:820}});await c.addInitScript(u=>{window.UID=u;window.__sh=[];Object.defineProperty(navigator,'share',{value:async o=>{window.__sh.push(o.text)}})},uid);
await c.route('**/js/config.js*',r=>r.fulfill({contentType:'text/javascript',body:"const APK_ULTIMA=4,NUBE={projectId:'demo-s',apiKey:'x',appId:'x'};"}));await c.route('**/js/firebase.js*',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('/tmp/fb/fbtest.js','utf8')}));
const p=await c.newPage();p.on('pageerror',e=>{console.log('ERR',uid,e.message);process.exitCode=1});return p};const W=ms=>new Promise(s=>setTimeout(s,ms)),T=(p,s)=>p.textContent(s),foto=(p,n)=>p.screenshot({path:`/tmp/t/u_${n}.png`});
const a=await ctx('ana'),v=await ctx(''),r=await ctx('bea');
await a.goto(U+'#acta/5-tnt-chuster');await a.click('[data-a=dadoC]');await a.check('[data-t=directo]');await a.click('[data-a=empieza]');await a.waitForSelector('.nube .vivo');
await v.goto(U);await v.click('#marcador');await v.waitForSelector('.estado .vivo');await v.click('[data-a=salta]');
await a.click('.mesa [data-a=tur]');for(let i=0;i<9;i++)await a.click('.mesa [data-d="1"]');assert.match(await T(a,'.turno'),/Turno 2.*2ª parte/);await W(900);assert.match(await T(v,'.estado'),/2ª parte, turno 2/);
await a.click('.gente li:nth-child(1) button');await a.click('#ventana [data-d="-1"]');await a.click('[data-a=mas1][data-k=t]');await foto(a,1);await a.click('[data-de]');await foto(a,2);await a.click('[data-k=esq]');await W(300);assert.match(await T(a,'.mesa'),/cae esquivando/);await foto(a,3);
await v.waitForSelector('#canto:not([hidden])');await W(700);await foto(v,4);await W(900);
await a.click('[data-a=invita]');await a.waitForFunction(()=>window.__sh.length);await r.goto((await a.evaluate(()=>window.__sh.at(-1))).split('\n').pop());await r.waitForSelector('.gente');
const suelta=async(p,k,sel)=>{await p.click('.mesa [data-a=otras]');await p.click(`[data-a=ot][data-k=${k}]`);await p.click(sel)};
await Promise.all([suelta(a,'seg','[data-a=otPon][data-e="0"]'),suelta(r,'fal','[data-a=otPon][data-e="0"][data-n="2"]')]);await W(1200);
assert.equal(await a.locator('.sueltas li').count(),3);assert.equal(await r.locator('.sueltas li').count(),3);
await suelta(a,'pat','[data-a=otPon][data-d="7"]');await a.waitForSelector('#ventana[open] [data-t=cli]');await a.selectOption('#ventana [data-t=cli]','2');await W(900);
const l=await v.locator('.jugadas li').allTextContents();console.log(l);assert.equal(l.length,5);assert.ok(l.every(x=>/2ª parte, turno 1/.test(x)));
while(await v.locator('#canto:not([hidden])').count()){await v.click('#canto');await W(80)}await v.evaluate(()=>document.querySelector('.jugadas').scrollIntoView());await W(300);await foto(v,5);
await a.click('.sueltas li:nth-child(1) [data-a=otQuita]');await W(900);assert.equal(await v.locator('.jugadas li').count(),4);assert.equal(await r.locator('.sueltas li').count(),3);
await a.click('[data-a=acaba]');await a.click('[data-a=cronica]');console.log(await a.inputValue('#cro'));await b.close();console.log('bien')})().catch(e=>{console.log('FALLO',e.message.slice(0,500));process.exit(1)})
