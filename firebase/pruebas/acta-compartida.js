const {chromium}=require('playwright'),fs=require('fs');const INI=async(p,dir)=>{await p.waitForSelector('[data-a=empieza]');await p.click('[data-a=dadoC]');if(dir)await p.check('[data-t=directo]');await p.click('[data-a=empieza]');await p.waitForSelector('.gente')};const U='http://localhost:8123/';
(async()=>{const b=await chromium.launch();
const ctx=async(uid,w=390)=>{const c=await b.newContext({viewport:{width:w,height:820}});await c.addInitScript(u=>{window.UID=u;window.__sh=[];Object.defineProperty(navigator,'share',{value:async o=>{window.__sh.push(o.text)}})},uid);
await c.route('**/js/config.js*',r=>r.fulfill({contentType:'text/javascript',body:"const NUBE={projectId:'demo-s',apiKey:'x',appId:'x'};"}));await c.route('**/js/firebase.js*',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('/tmp/fb/fbtest.js','utf8')}));
const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',uid,e.message));p.on('console',m=>/error|warning/.test(m.type())&&console.log('CON',uid,m.text().slice(0,200)));return p};
const a=await ctx('ana'),r=await ctx('bea'),v=await ctx('',390),sh=p=>p.evaluate(()=>window.__sh.at(-1));const W=ms=>new Promise(s=>setTimeout(s,ms));
const num=async p=>(await p.textContent('.cartel .num')).trim();
await a.goto(U+'#acta/5-miguel-yoni');await INI(a);
const tocar=async(p,n,f)=>{await p.click(`.gente li:nth-child(${n}) button`);await f(p);await p.click('[data-a=cierra]')},td=p=>p.click('[data-a=mas1][data-k=t]');
await tocar(a,1,td);await a.click('[data-a=directo]');await a.waitForSelector('.vivo');await a.click('[data-a=siguenos]');await W(200);const dir=(await sh(a)).split('\n').pop();
await a.click('[data-a=invita]');await a.waitForFunction(()=>window.__sh.length>1);const inv=(await sh(a)).split('\n').pop();console.log(dir,'\n',inv);
await v.goto(dir);await v.waitForSelector('.jugadas');console.log('espectador:',await num(v),await v.textContent('.jugadas ol'));
await v.click('[data-a=salta]');await v.click('[data-a=avisos]');
await r.goto(inv);await r.waitForSelector('.gente');console.log('rival entra:',await num(r),await r.evaluate(()=>location.hash));
await r.click('[role=tab]:nth-child(2)');await tocar(r,1,td);await W(900);console.log('tras TD rival -> ana',await num(a),'espectador',await num(v),'| cartel:',await v.textContent('#canto'));await v.screenshot({path:'/tmp/t/n_v.png'});
// a la vez
await Promise.all([tocar(a,2,async p=>{await td(p);await p.selectOption('[data-h=hc]','15')}),tocar(r,2,async p=>{await p.selectOption('[data-h=hr]','15');await p.fill('[data-h=sec]','Muerto')})]);await W(1200);
console.log('simultaneo: ana',await num(a),'bea',await num(r),'ver',await num(v),await v.locator('.jugadas li').count(),'jugadas');
// corregir
await tocar(a,2,p=>p.click('[data-a=menosYa][data-k=t]'));await W(1000);console.log('corregido:',await num(v),await v.locator('.jugadas li').count(),'jugadas');
// escribiendo mientras llega algo
await r.fill('#masNom','Hola');await r.focus('#masNom');await tocar(a,3,td);await W(900);await r.keyboard.type(' que tal');await W(900);console.log('foco:',await r.inputValue('#masNom'),await num(r));await r.evaluate(()=>document.activeElement.blur());await W(600);console.log('tras blur',await num(r));
// sin red
await a.context().setOffline(true);await tocar(a,4,td);await a.reload().catch(()=>{});await a.context().setOffline(false);await a.goto('about:blank');await a.goto(U+'#acta/5-miguel-yoni');await a.waitForSelector('.gente');await W(2500);console.log('sin red y recarga: ana',await num(a),'ver',await num(v));
// portada de un tercero
const h=await ctx('');await h.goto(U);await h.waitForSelector('#marcador .vivo');await W(400);console.log('portada',await h.textContent('#marcador'));await h.screenshot({path:'/tmp/t/n_h.png'});
await a.screenshot({path:'/tmp/t/n_a.png'});
await a.click('[data-a=acaba]');await a.click('[data-a=enviar]');await a.waitForFunction(()=>document.querySelector('.enviada'));await W(600);await a.screenshot({path:'/tmp/t/n_e.png'});console.log('fin:',await v.textContent('.estado'),'| portada vivos',await h.locator('#marcador .vivo').count());
await h.goto(U+'#acta');await h.waitForFunction(()=>/Partidos finalizados/.test(document.querySelector('#enNube')?.textContent));console.log(await h.textContent('#enNube'));
await v.goto(U+'#unir=aaaaaaaaaaaaaaaaaaaa.bbbbbbbbbbbbbbbbbbbb');await W(1500);console.log(await v.textContent('#main h2').catch(()=>'-'));
await b.close()})().catch(e=>{console.log('FALLO',e.message.slice(0,400));process.exit(1)})
