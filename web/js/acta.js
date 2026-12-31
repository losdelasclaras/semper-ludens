/* Acta de partido: se rellena durante el partido, se guarda sola en este dispositivo y se envía con un enlace que la lleva dentro. */
const Acta = (() => {
  const GRAV = n => n <= 8 ? 'Herido leve' : n <= 10 ? 'Herido grave' : n <= 12 ? 'Lesión permanente' : n <= 14 ? 'Secuela' : 'Muerto';
  // Puntos del Trofeo Ayusín-Lombardi: solo «defensor derribado» (calavera).
  const CAL = [['1 calavera', 1], ['1 calavera y turnover', 2], ['1 calavera, reroll y 1 calavera', 3], ['2 calaveras', 2], ['2 calaveras y turnover', 4], ['2 calaveras, reroll y 2 calaveras', 6], ['3 calaveras', 3], ['3 calaveras y turnover', 6], ['3 calaveras, reroll y 3 calaveras', 9]];
  const NUMS = [['val', 'Valoración (miles)'], ['fama', 'FAMA'], ['ti', 'Tesoro inicial (miles)'], ['rec', 'Recaudación (miles)'], ['tf', 'Tesoro final (miles)'], ['ffi', 'FF inicial'], ['ff', 'FF final']];
  const TXT = [['adq', 'Adquisiciones'], ['inc', 'Incentivos'], ['obs', 'Observaciones']];
  let C, A = null, lado = 0, quien = null, seguro = false;
  const $ = s => document.querySelector(s);
  const id = a => `${a.j}-${a.l}-${a.v}`, caja = k => 'acta:' + k;
  const entre = (n, a, b) => Number.isFinite(+n) && n !== '' && n !== null ? Math.min(b, Math.max(a, Math.round(+n))) : null;
  const txt = (s, n) => String(s ?? '').slice(0, n);

  // Lo que llega en un enlace o de una versión anterior se rehace campo a campo.
  function limpia(o) {
    if (!o || !C.eq(o.l) || !C.eq(o.v) || o.l === o.v) return null;
    const eq = s => { const r = { js: (Array.isArray(s?.js) ? s.js : []).slice(0, 40).map(p => ({ n: txt(p?.n, 4), nom: txt(p?.nom, 60), p: entre(p?.p, 0, 99) || 0, i: entre(p?.i, 0, 99) || 0, t: entre(p?.t, 0, 99) || 0, m: p?.m ? 1 : 0,
      hc: lista(p?.hc), hr: lista(p?.hr), k: (Array.isArray(p?.k) ? p.k : []).slice(0, 40).map(x => entre(x, 1, 9)).filter(Boolean), sec: txt(p?.sec, 80), sub: txt(p?.sub, 120), x: p?.x ? 1 : 0 })) };
      for (const [k] of NUMS) r[k] = entre(s?.[k], k === 'fama' ? -9 : 0, 99999);
      for (const [k] of TXT) r[k] = txt(s?.[k], 600);
      return r; };
    const lista = a => (Array.isArray(a) ? a : []).slice(0, 20).map(x => entre(x, 1, 16)).filter(Boolean);
    return { j: entre(o.j, 0, 99) || 0, l: o.l, v: o.v, ent: entre(o.ent, 0, 9999), conc: o.conc === 1 || o.conc === 2 ? o.conc : 0, e: [eq(o.e?.[0]), eq(o.e?.[1])] };
  }
  const nueva = (j, l, v) => { const s = e => ({ js: [], val: e.valoracion, ti: e.tesoreria, ffi: e.hinchas }); return limpia({ j, l, v, e: [s(C.eq(l)), s(C.eq(v))] }); };
  const lee = k => { try { return limpia(JSON.parse(localStorage.getItem(caja(k)))); } catch { return null; } };
  const guarda = () => { try { localStorage.setItem(caja(id(A)), JSON.stringify(A)); } catch { /* sin sitio o en privado */ } };
  const borradores = () => { try { return Object.keys(localStorage).filter(k => k.startsWith('acta:')).map(k => lee(k.slice(5))).filter(Boolean); } catch { return []; } };

  const suma = (s, k) => s.js.reduce((n, p) => n + (Array.isArray(p[k]) ? p[k].length : p[k]), 0);
  const td = (a, i) => a.conc ? (a.conc - 1 === i ? 0 : 2) : suma(a.e[i], 't');
  const calav = p => p.k.reduce((a, b) => a + b, 0);
  const final = s => s.tf ?? (s.ti !== null && s.rec !== null ? s.ti + s.rec : null);
  const jornada = a => a.j ? `Jornada ${a.j}` : 'Play-off';
  const partes = p => [p.t && `${p.t} TD`, p.p && `${p.p} ${p.p === 1 ? 'pase' : 'pases'}`, p.i && `${p.i} INT`, p.m && 'MVP', ...p.hc.map(h => `H+(${h})`), ...p.hr.map(h => `H−(${h})`), p.sec, p.k.length && `Calaveras: ${calav(p)}`, p.sub && `Sube: ${p.sub}`].filter(Boolean);
  const vacio = p => !partes(p).length && !p.x;
  // Plantilla de la hoja (sin los muertos, que llevan una cruz en el número) más lo que se añada a mano.
  function gente(i) {
    const e = C.eq(i ? A.v : A.l), js = A.e[i].js;
    const hoja = e.jugadores.filter(j => /^\d+$/.test(j.num)).map(j => ({ hoja: j, p: js.find(p => p.n === j.num && p.nom === j.nombre) || { n: j.num, nom: j.nombre } }));
    return [...hoja, ...js.filter(p => !hoja.some(h => h.p === p)).map(p => ({ p }))];
  }
  const ficha = (n, nom, x) => { const js = A.e[lado].js; let p = js.find(q => q.n === n && q.nom === nom); if (!p) js.push(p = { n, nom, p: 0, i: 0, t: 0, m: 0, hc: [], hr: [], k: [], sec: '', sub: '', x: x ? 1 : 0 }); return p; };

  async function empaqueta(a) {
    const b = new TextEncoder().encode(JSON.stringify(a, (k, v) => v === null || v === '' || v === 0 && k !== 'j' || Array.isArray(v) && !v.length ? undefined : v));
    const z = typeof CompressionStream === 'undefined' ? null : new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    return (z ? 'z' : 'n') + btoa(String.fromCharCode(...(z || b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  async function abre(s) {
    if (s.length > 20000) return null;
    const b = Uint8Array.from(atob(s.slice(1).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const st = new Blob([b]).stream(), r = (s[0] === 'z' ? st.pipeThrough(new DecompressionStream('deflate-raw')) : st).getReader(), t = new TextDecoder();
    let o = ''; for (;;) { const { done, value } = await r.read(); if (done) break; o += t.decode(value, { stream: true }); if (o.length > 2e5) return null; }
    return limpia(JSON.parse(o));
  }
  const enlace = async a => `${location.origin}${location.pathname}#acta=${await empaqueta(a)}`;
  const resumen = a => { const L = C.eq(a.l), V = C.eq(a.v); return `Acta de Blood Bowl, ${jornada(a)}\n${L.nombre} (${L.entrenador}) ${td(a, 0)} - ${td(a, 1)} ${V.nombre} (${V.entrenador})\nHeridas causadas: ${suma(a.e[0], 'hc')} - ${suma(a.e[1], 'hc')}${a.conc ? `\nConcedido por ${a.conc === 1 ? L.nombre : V.nombre}` : ''}\nActa completa:`; };

  const cartel = a => { const { esc, logo, eq } = C, u = (e, g) => `<div>${logo(e, g)}<b>${esc(e.nombre)}</b></div>`;
    return `<div class="cartel">${u(eq(a.l))}<div><small>${jornada(a)}</small><span class="num">${td(a, 0)} – ${td(a, 1)}</span><small>Heridas ${suma(a.e[0], 'hc')} – ${suma(a.e[1], 'hc')}</small></div>${u(eq(a.v), 1)}</div>`; };

  function elegir() {
    const { esc, D, eq, logo } = C, b = borradores(), tiene = new Set(b.map(id)), pend = D.partidos.filter(m => !m.jugado);
    const f = (a, sub) => `<a class="par" href="#acta/${esc(id(a))}"><span>${logo(eq(a.l))}${esc(eq(a.l).nombre)}</span><span class="num">VS<small>${sub}</small></span><span>${logo(eq(a.v), 1)}${esc(eq(a.v).nombre)}</span></a>`;
    const op = `<option value="">Elige equipo</option>` + [...D.equipos].sort((x, y) => x.nombre.localeCompare(y.nombre, 'es')).map(e => `<option value="${esc(e.id)}">${esc(e.nombre)}</option>`).join('');
    return `<h2>Acta de partido</h2><p class="nota arriba">Elige tu partido y ve apuntando mientras jugáis. Se guarda sola en este dispositivo. Al acabar, se la envías al organizador.</p>
${b.length ? `<section class="jor"><h3>Empezadas en este dispositivo</h3>${b.map(a => f(a, 'Seguir')).join('')}</section>` : ''}
${[...new Set(pend.map(m => m.jornada))].map(j => `<section class="jor"><h3>Jornada ${+j}</h3>${pend.filter(m => m.jornada === j).map(m => ({ j, l: m.local, v: m.visitante })).filter(a => !tiene.has(id(a))).map(a => f(a, 'Crear acta')).join('') || '<p class="nota">Ya las tienes todas empezadas.</p>'}</section>`).join('')}
<section class="jor"><h3>Play-off u otro partido</h3><div class="campos"><label>Local<select id="otroL">${op}</select></label><label>Visitante<select id="otroV">${op}</select></label></div><p class="fila"><button class="pri" data-a="otro">Crear acta</button></p><p class="aviso" id="otroAviso" role="status"></p></section>`;
  }

  function editar() {
    const { esc, eq, foto } = C, tab = (n, t) => `<button role="tab" aria-selected="${lado === n}" data-a="lado" data-n="${n}">${esc(t)}</button>`;
    let c;
    if (lado < 2) {
      const e = eq(lado ? A.v : A.l);
      c = `<ul class="gente">${gente(lado).map(({ hoja, p }) => { const x = p.hc ? partes(p) : []; return `<li><button data-a="jugador" data-n="${esc(p.n)}" data-nom="${esc(p.nom)}">${foto({ ...hoja, num: p.n }, e)}<span><b>${esc(p.nom)}</b><small>${esc(hoja ? hoja.posicion : 'Añadido a mano')}${hoja?.baja && A.j === e.hojaJornada + 1 ? '. Según su hoja, se pierde este partido' : ''}</small>${x.length ? `<span class="marcas">${x.map(t => `<i>${esc(t)}</i>`).join('')}</span>` : ''}</span></button></li>`; }).join('')}</ul>
<div class="campos otro"><label>Nº<input id="masN" inputmode="numeric" maxlength="3"></label><label>Independiente, estelar o fichaje<input id="masNom" maxlength="60" placeholder="Nombre"></label><button class="sec" data-a="mas">Añadir</button></div>`;
    } else {
      const eqq = i => { const s = A.e[i], e = eq(i ? A.v : A.l); return `<section><h3>${esc(e.nombre)}</h3><div class="campos">${NUMS.map(([k, t]) => `<label>${t}<input type="number" inputmode="numeric" data-c="${i}.${k}" value="${s[k] ?? ''}"${k === 'tf' ? ` placeholder="${final(s) ?? ''}"` : ''}></label>`).join('')}</div>${TXT.map(([k, t]) => `<label class="largo">${t}<textarea rows="2" maxlength="600" data-c="${i}.${k}">${esc(s[k])}</textarea></label>`).join('')}</section>`; };
      c = `<div class="campos"><label>Entrada de público (miles)<input type="number" inputmode="numeric" data-c="ent" value="${A.ent ?? ''}"></label><label>¿Alguien concedió?<select data-c="conc"><option value="0">No</option>${[1, 2].map(n => `<option value="${n}"${A.conc === n ? ' selected' : ''}>Concede ${esc(eq(n === 1 ? A.l : A.v).nombre)}</option>`).join('')}</select></label></div><div class="divs">${eqq(0)}${eqq(1)}</div><div id="repaso">${repaso()}</div>
<p class="fila"><button class="pri" data-a="enviar">Enviar el acta</button><button class="sec" data-a="copiar">Copiar enlace</button><button class="sec" data-a="ver">Ver el acta completa</button></p><p class="aviso" id="dicho" role="status"></p><p class="fila"><button class="pel" data-a="borrar">${seguro ? '¿Seguro? Pulsa otra vez para borrarla' : 'Borrar esta acta'}</button></p>`;
    }
    return `${cartel(A)}<div class="tabs" role="tablist">${tab(0, eq(A.l).nombre)}${tab(1, eq(A.v).nombre)}${tab(2, 'Cierre y enviar')}</div>${c}`;
  }
  function repaso() {
    const f = [], n = i => C.eq(i ? A.v : A.l).nombre;
    for (const i of [0, 1]) {
      if (!suma(A.e[i], 'm') && !(A.conc && A.conc - 1 === i)) f.push(`Falta el MVP de ${n(i)}.`);
      if (A.e[i].rec === null) f.push(`Falta la recaudación de ${n(i)}.`);
      if (suma(A.e[i], 'hr') > suma(A.e[1 - i], 'hc')) f.push(`${n(i)} recibe más heridas de las que causa ${n(1 - i)}.`);
    }
    return f.length ? `<div class="repaso"><b>Antes de enviarla, repasa:</b><ul>${f.map(x => `<li>${C.esc(x)}</li>`).join('')}</ul></div>` : '';
  }

  // El acta entera, con las mismas columnas que la hoja oficial.
  function completa(a, botones) {
    const { esc, eq } = C, k = n => n === null ? '–' : `${n}K`, v = n => n ?? '–';
    const t = i => { const s = a.e[i], e = eq(i ? a.v : a.l), js = s.js.filter(p => !vacio(p)).sort((x, y) => (+x.n || 99) - (+y.n || 99));
      return `<section class="hoja"><h3>${esc(e.nombre)}</h3><p>${esc(`${i ? 'Visitante' : 'Local'}. ${e.entrenador}, ${e.raza}. Valoración ${k(s.val)}`)}</p>
<dl>${[['Tesoro inicial', k(s.ti)], ['Recaudación', k(s.rec)], ['Tesoro final', k(final(s))], ['FF inicial', v(s.ffi)], ['FF final', v(s.ff)], ['FAMA', v(s.fama)]].map(([x, y]) => `<div><dt>${x}</dt><dd>${y}</dd></div>`).join('')}</dl>
<div class="desliza"><table><thead><tr><th class="i">Nº</th><th class="i">Jugador</th><th>Pase</th><th>INT</th><th>TD</th><th>MVP</th><th class="i">Heridas</th><th>Calav.</th><th class="i">Subidas</th></tr></thead><tbody>${js.map(p => `<tr><td class="i">${esc(p.n)}</td><td class="i">${esc(p.nom)}</td><td>${p.p || ''}</td><td>${p.i || ''}</td><td>${p.t || ''}</td><td>${p.m ? 'X' : ''}</td><td class="i">${esc([...p.hc.map(h => `H+(${h})`), ...p.hr.map(h => `H−(${h})`), p.sec].filter(Boolean).join(' '))}</td><td>${calav(p) || ''}</td><td class="i">${esc(p.sub)}</td></tr>`).join('') || '<tr><td class="i" colspan="9">Sin nada apuntado</td></tr>'}</tbody></table></div>
${TXT.filter(([x]) => s[x]).map(([x, y]) => `<p><b>${y}:</b> ${esc(s[x])}</p>`).join('')}</section>`; };
    return `${cartel(a)}<p class="nota arriba">${a.ent === null ? '' : `Entrada: ${a.ent}K. `}${a.conc ? esc(`Partido concedido por ${eq(a.conc === 1 ? a.l : a.v).nombre}. `) : ''}H+: herida causada. H−: herida recibida.</p><div class="divs hojas">${t(0)}${t(1)}</div><p class="fila noimp">${botones}</p><p class="aviso noimp" id="dicho" role="status"></p>`;
  }

  function ventana() {
    const d = $('#ventana'), p = ficha(quien.n, quien.nom), { esc } = C;
    const paso = (k, t) => `<div class="paso"><span>${t}</span><button data-a="menos" data-k="${k}" aria-label="Quitar ${t}">−</button><b class="num">${p[k]}</b><button data-a="mas1" data-k="${k}" aria-label="Sumar ${t}">+</button></div>`;
    const her = (k, t) => `<label>${t}<select data-h="${k}"><option value="">Añadir (resultado del 1D16)</option>${Array.from({ length: 16 }, (_, i) => `<option value="${i + 1}">${i + 1}: ${GRAV(i + 1)}</option>`).join('')}</select></label>${p[k].length ? `<p class="marcas">${p[k].map((h, i) => `<button data-a="quita" data-k="${k}" data-i="${i}" aria-label="Quitar ${GRAV(h)}, ${h}">${h}: ${GRAV(h)} ✕</button>`).join('')}</p>` : ''}`;
    d.innerHTML = `<div class="tit"><h3>${esc(p.n)}. ${esc(p.nom)}</h3><button class="pri" data-a="cierra">Listo</button></div>${paso('t', 'Touchdowns')}${paso('p', 'Pases')}${paso('i', 'Intercepciones')}
<label class="paso"><span>MVP del equipo</span><input type="checkbox" data-h="m"${p.m ? ' checked' : ''}></label>${her('hc', 'Heridas causadas (H+)')}${her('hr', 'Heridas recibidas (H−)')}
${p.hr.some(h => h > 10) ? `<label>Qué secuela o lesión<input data-h="sec" maxlength="80" value="${esc(p.sec)}" placeholder="Por ejemplo, −1 MO"></label>` : ''}
<label>Calaveras (Trofeo Ayusín-Lombardi)<select data-h="k"><option value="">Añadir bloqueo fallado</option>${CAL.map(([t, n]) => `<option value="${n}">${t}: ${n} ${n === 1 ? 'punto' : 'puntos'}</option>`).join('')}</select></label>${p.k.length ? `<p class="marcas">${p.k.map((n, i) => `<button data-a="quita" data-k="k" data-i="${i}" aria-label="Quitar ${n} puntos">${n} ${n === 1 ? 'punto' : 'puntos'} ✕</button>`).join('')}</p>` : ''}
<label>Subida<input data-h="sub" maxlength="120" value="${esc(p.sub)}" placeholder="Por ejemplo, Placar"></label>${p.x ? '<p><button class="pel" data-a="fuera">Quitar a este jugador del acta</button></p>' : ''}`;
    if (!d.open) d.showModal();
  }
  const cierra = () => { if (!A) return; A.e.forEach(s => { s.js = s.js.filter(p => !vacio(p)); }); guarda(); C.repinta(); };
  const di = t => { const x = $('#dicho'); if (x) x.textContent = t; };

  async function envia(copiar) {
    const u = await enlace(A), t = resumen(A);
    if (copiar) { try { await navigator.clipboard.writeText(`${t}\n${u}`); di('Copiado. Pégalo donde quieras enviarlo.'); } catch { di(`No se ha podido copiar. Este es el enlace: ${u}`); } return; }
    if (navigator.share) { try { await navigator.share({ text: `${t}\n${u}` }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    location.href = 'https://wa.me/?text=' + encodeURIComponent(`${t}\n${u}`);
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, p = quien && A && $('#ventana').open ? ficha(quien.n, quien.nom) : null;
    if (a !== 'borrar') seguro = false;
    if (a === 'otro') { const l = $('#otroL').value, v = $('#otroV').value; if (!l || !v || l === v) $('#otroAviso').textContent = 'Elige dos equipos distintos.'; else location.hash = `acta/0-${l}-${v}`; }
    else if (a === 'recibe') { A = C.recibida; guarda(); lado = 0; location.hash = 'acta/' + id(A); }
    else if (a === 'imprime') { const n = document.title; document.title = C.eq(C.recibida.l).entrenador + ' vs ' + C.eq(C.recibida.v).entrenador; print(); document.title = n; }
    else if (!A) return;
    else if (a === 'lado') { lado = +b.dataset.n; C.repinta(); $('[role=tab][aria-selected=true]')?.focus(); }
    else if (a === 'jugador') { quien = { n: b.dataset.n, nom: b.dataset.nom }; ventana(); }
    else if (a === 'mas') { const nom = $('#masNom').value.trim(), n = $('#masN').value.trim(); if (!nom) return $('#masNom').focus(); quien = { n: n || '*', nom }; ficha(quien.n, nom, 1).x = 1; guarda(); ventana(); }
    else if (p && (a === 'mas1' || a === 'menos')) { const k = b.dataset.k; p[k] = Math.max(0, Math.min(99, p[k] + (a === 'menos' ? -1 : 1))); guarda(); ventana(); $(`#ventana [data-a=${a}][data-k=${k}]`).focus(); }
    else if (p && a === 'quita') { p[b.dataset.k].splice(+b.dataset.i, 1); guarda(); ventana(); }
    else if (p && a === 'fuera') { A.e[lado].js = A.e[lado].js.filter(q => q !== p); $('#ventana').close(); }
    else if (a === 'cierra') $('#ventana').close();
    else if (a === 'enviar') envia(); else if (a === 'copiar') envia(true);
    else if (a === 'ver') empaqueta(A).then(z => { location.hash = 'acta=' + z; });
    else if (a === 'borrar') { if (!seguro) { seguro = true; C.repinta(); } else { seguro = false; localStorage.removeItem(caja(id(A))); A = null; location.hash = 'acta'; } }
  });
  document.addEventListener('change', e => {
    const h = e.target.dataset?.h; if (!h || !A || !quien) return;
    const p = ficha(quien.n, quien.nom);
    if (h === 'm') p.m = e.target.checked ? 1 : 0;
    else if (h === 'sec' || h === 'sub') p[h] = e.target.value.trim();
    else if (e.target.value) { p[h].push(+e.target.value); ventana(); }
    guarda();
  });
  document.addEventListener('input', e => {
    const c = e.target.dataset?.c; if (!c || !A) return;
    const [i, k] = c.split('.'), x = e.target.value;
    if (c === 'ent') A.ent = entre(x, 0, 9999); else if (c === 'conc') { A.conc = +x; guarda(); return C.repinta(); }
    else A.e[i][k] = TXT.some(t => t[0] === k) ? x : entre(x, k === 'fama' ? -9 : 0, 99999);
    guarda(); $('#repaso').innerHTML = repaso();
    if (k === 'ti' || k === 'rec') $(`[data-c="${i}.tf"]`).placeholder = final(A.e[i]) ?? '';
  });
  $('#ventana').addEventListener('close', cierra);
  $('#ventana').addEventListener('click', e => { if (e.target.id === 'ventana') e.target.close(); });

  return {
    clave: (j, l, v) => id({ j, l, v }),
    pinta(resto, ctx) {
      C = Object.assign(C || {}, ctx); let m;
      if (resto[0] === '=') {
        A = null;
        if (C.cod !== resto) { C.cod = resto; C.recibida = undefined; abre(resto.slice(1)).catch(() => null).then(a => { if (C.cod === resto) { C.recibida = a; C.repinta(); } }); }
        if (C.recibida === undefined) return '<p class="aviso">Abriendo el acta…</p>';
        if (!C.recibida) return '<h2>No se ha podido abrir el acta</h2><p>El enlace está incompleto. Pide que te lo envíen otra vez.</p>';
        const k = id(C.recibida), mia = lee(k), igual = mia && JSON.stringify(mia) === JSON.stringify(C.recibida);
        return completa(C.recibida, `${C.enApk ? '' : '<button class="pri" data-a="imprime">Imprimir o guardar en PDF</button>'}${igual ? `<a class="sec bot" href="#acta/${k}">Volver a rellenarla</a>` : `<button class="sec" data-a="recibe">${mia ? 'Cambiar la que tengo aquí por esta' : 'Seguir rellenándola en este dispositivo'}</button>`}`);
      }
      if ((m = /^\/(\d+)-([a-z0-9]+)-([a-z0-9]+)$/.exec(resto)) && C.eq(m[2]) && C.eq(m[3]) && m[2] !== m[3]) {
        if (!A || id(A) !== resto.slice(1)) { A = lee(resto.slice(1)) || nueva(+m[1], m[2], m[3]); lado = 0; }
        return editar();
      }
      A = null; return elegir();
    },
  };
})();
