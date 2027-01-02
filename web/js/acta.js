/* Acta de partido: se rellena durante el partido, se guarda sola en este dispositivo y se envía con un enlace que la lleva dentro. */
const Acta = (() => {
  const GRAV = n => n <= 8 ? 'Herido leve' : n <= 10 ? 'Herido grave' : n <= 12 ? 'Lesión permanente' : n <= 14 ? 'Secuela' : 'Muerto';
  // Puntos del Trofeo Ayusín-Lombardi: solo «defensor derribado» (calavera).
  const CAL = [['1 calavera', 1], ['1 calavera y turnover', 2], ['1 calavera, reroll y 1 calavera', 3], ['2 calaveras', 2], ['2 calaveras y turnover', 4], ['2 calaveras, reroll y 2 calaveras', 6], ['3 calaveras', 3], ['3 calaveras y turnover', 6], ['3 calaveras, reroll y 3 calaveras', 9]];
  const NUMS = [['val', 'Valoración (miles)'], ['fama', 'FAMA'], ['ti', 'Tesoro inicial (miles)'], ['rec', 'Recaudación (miles)'], ['tf', 'Tesoro final (miles)'], ['ffi', 'FF inicial'], ['ff', 'FF final']];
  const TXT = [['adq', 'Adquisiciones'], ['inc', 'Incentivos'], ['obs', 'Observaciones']];
  // Fases: 0 antes de iniciar, 1 en juego, 2 finalizado (se cierra el acta). Clima, inicio y final son del partido, pero viajan
  // en el lado local (e[0].cli, .ini, .fin): las reglas de la base de datos no admiten campos nuevos fuera de los dos equipos.
  // Dados guardados por equipo: dp público (2D6), dt tesorería (1D6), df Fan Factor (3D6 o 2D6).
  const DADOS = [['cli', 2, 12], ['ini', 0, 9e15], ['fin', 0, 9e15], ['dp', 2, 12], ['dt', 1, 6], ['df', 2, 18], ['tur', 11, 44], ['vcc', 0, 999], ...[...TECNICO, ...INCENTIVOS].map(x => [x[0], 0, x[2]])];
  const CLIMAS = [['Calor sofocante', '1D3 jugadores al azar de cada equipo no vuelven tras cada entrada.'], ['Muy soleado', '−1 a todos los pases.'], ['Buen tiempo', 'Sin efecto.'], ['Lluvia', '−1 a atrapar, interceptar o recoger el balón del suelo.'], ['Ventisca', 'Solo pases rápidos y cortos. Forzar una casilla falla con 1-2.']];
  // Jugadas sueltas: no cuentan para el acta oficial, pero salen en el directo y en la crónica. Van en e[i].ot, no en «jugadas»,
  // porque la app de Android (versión 4) lee esa lista y no las conoce. s: también puede ser del equipo, sin jugador.
  const OTRAS = {
    esq: { t: 'Cae esquivando', g: '¡Al suelo!', f: 'cae esquivando' }, forz: { t: 'Cae forzando', g: '¡Se pasó!', f: 'cae forzando' },
    dob: { t: 'Doble 1', g: '¡Doble 1!', f: 'saca un doble 1', s: 1 }, rec: { t: 'Se le escapa al recogerlo', g: '¡Se le escapa!', f: 'no consigue recoger el balón' },
    per: { t: 'Pierde el balón', g: '¡Balón suelto!', f: 'pierde el balón', s: 1 }, rob: { t: 'Quita el balón al rival', g: '¡Robo!', f: 'le quita el balón al rival' },
    pf: { t: 'Pase fallado', g: '¡Pase fallado!', f: 'falla el pase' }, pub: { t: 'Empujado al público', g: '¡Al público!', f: 'acaba entre el público' },
    fal: { t: 'Hace una falta', g: '¡Falta!', f: 'hace una falta' }, exp: { t: 'Expulsado', g: '¡Expulsado!', f: 'se va expulsado' },
    arb: { t: 'Discute con el árbitro', g: '¡Árbitro!', f: 'discute con el árbitro', s: 1 }, sob: { t: 'Soborno', g: '¡Soborno!', f: 'soborna al árbitro', s: 1 },
    ko: { t: 'Queda KO', g: '¡KO!', f: 'queda KO' }, vue: { t: 'Vuelve del KO', g: '¡Ha vuelto!', f: 'se recupera y vuelve del KO' },
    seg: { t: 'Segunda oportunidad gastada', g: '¡Otra vez!', f: 'gasta una segunda oportunidad', s: 1 }, pat: { t: 'Patada inicial', g: '¡Patada!' } };
  const PATADAS = ['Árbitro intimidado', 'Tiempo muerto', 'Defensa sólida', 'Patada alta', 'Los hinchas animan', 'Entrenador brillante', 'Cambio de clima', 'Anticipación', '¡Penetración!', 'Pedrada', 'Invasión de campo'];
  // Turno: parte por diez más turno. La prórroga (solo en play-off) son las partes 3 y 4, de cuatro turnos.
  const turnos = a => [1, 2, ...(a.j ? [] : [3, 4])].flatMap(p => Array.from({ length: p < 3 ? 8 : 4 }, (_, i) => p * 10 + i + 1));
  const parte = t => { const p = Math.floor(t / 10); return p < 3 ? `${p}ª parte` : `Prórroga, ${p - 2}ª parte`; }, enTurno = t => t ? `${parte(t)}, turno ${t % 10}` : '';
  const SOL = '<circle cx="24" cy="24" r="9" fill="#ffd84d"/><path d="M24 4v7M24 37v7M4 24h7M37 24h7M10 10l5 5M33 33l5 5M38 10l-5 5M15 33l-5 5" stroke="#ffd84d" stroke-width="4" stroke-linecap="round"/>', NUBEI = c => `<path d="M14 30a8 8 0 0 1 1-16 11 11 0 0 1 21 3 7 7 0 0 1-1 13z" fill="${c}"/>`;
  const ICONO = ['<path d="M25 3c3 9 13 13 13 25a14 14 0 0 1-28 0c0-7 5-9 6-15 4 2 5 5 5 8 4-4 6-10 4-18z" fill="#ff8a3c"/><path d="M24 24c2 5 6 6 6 11a6 6 0 0 1-12 0c0-5 5-6 6-11z" fill="#ffd84d"/>', SOL, `<g transform="translate(9 -5) scale(.8)">${SOL}</g><g transform="translate(-2 10)">${NUBEI('#fff')}</g>`, NUBEI('#c9d6e4') + '<path d="M16 35l-3 9M25 35l-3 9M34 35l-3 9" stroke="#6fb7ff" stroke-width="4" stroke-linecap="round"/>', NUBEI('#e8eef4') + '<path d="M14 36v8M10 40h8M25 37v8M21 41h8M36 36v8M32 40h8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'];
  const cual2 = t => t === 2 ? 0 : t === 3 ? 1 : t < 11 ? 2 : t - 8;
  const dado = n => crypto.getRandomValues(new Uint32Array(1))[0] % n + 1;
  let C, A = null, lado = 0, quien = null, seguro = false;
  let N = null, reloj = 0, pendiente = false, V = null, vivos = [];   // N: acta compartida; V: la que se está viendo en directo
  const $ = s => document.querySelector(s);
  const M = self.Movil;   // lo que añade la app de Android (Principal.java)
  const id = a => `${a.j}-${a.l}-${a.v}`, caja = k => 'acta:' + k;
  const entre = (n, a, b) => Number.isFinite(+n) && n !== '' && n !== null ? Math.min(b, Math.max(a, Math.round(+n))) : null;
  const txt = (s, n) => String(s ?? '').slice(0, n);

  // Lo que llega en un enlace o de una versión anterior se rehace campo a campo.
  function limpia(o) {
    if (!o || !C.eq(o.l) || !C.eq(o.v) || o.l === o.v) return null;
    const eq = s => { const r = { js: (Array.isArray(s?.js) ? s.js : []).slice(0, 40).map(p => ({ n: txt(p?.n, 4), nom: txt(p?.nom, 60), p: entre(p?.p, 0, 99) || 0, i: entre(p?.i, 0, 99) || 0, t: entre(p?.t, 0, 99) || 0, m: p?.m ? 1 : 0,
      hc: lista(p?.hc), hr: lista(p?.hr), k: (Array.isArray(p?.k) ? p.k : []).slice(0, 40).map(x => entre(x, 1, 9)).filter(Boolean), sec: txt(p?.sec, 80), sub: txt(p?.sub, 120), r: (Array.isArray(p?.r) ? p.r : []).slice(0, 6).map(x => entre(x, 0, 66) || 0), x: entre(p?.x === true ? 1 : p?.x, 0, 4) || 0, pos: txt(p?.pos, 40), hab: txt(p?.hab, 60), cos: entre(p?.cos, 0, 999) || 0 })) };
      for (const [k] of NUMS) r[k] = entre(s?.[k], k === 'fama' ? -9 : 0, 99999);
      for (const [k] of TXT) r[k] = txt(s?.[k], 600);
      for (const [k, a, b] of DADOS) r[k] = entre(s?.[k], a, b);
      r.ot = (Array.isArray(s?.ot) ? s.ot : []).filter(o => /^\d{13}[a-z]{2}$/.test(o?.id) && Object.hasOwn(OTRAS, o.k)).slice(0, 200).map(o => ({ id: o.id, k: o.k, n: txt(o.n, 4), nom: txt(o.nom, 60), d: entre(o.d, 0, 16) || 0, tu: entre(o.tu, 0, 44) || 0 })).sort((a, b) => a.id < b.id ? -1 : 1);
      return r; };
    const lista = a => (Array.isArray(a) ? a : []).slice(0, 20).map(x => entre(x, 1, 16)).filter(Boolean);
    return { j: entre(o.j, 0, 99) || 0, l: o.l, v: o.v, ent: entre(o.ent, 0, 9999), conc: o.conc === 1 || o.conc === 2 ? o.conc : 0, e: [eq(o.e?.[0]), eq(o.e?.[1])] };
  }
  const nueva = (j, l, v) => { const s = e => ({ js: [], val: e.valoracion, ti: e.tesoreria, ffi: e.hinchas }); return limpia({ j, l, v, e: [s(C.eq(l)), s(C.eq(v))] }); };
  const lee = k => { try { return limpia(JSON.parse(localStorage.getItem(caja(k)))); } catch { return null; } };
  const guarda = () => { calcula(); try { localStorage.setItem(caja(id(A)), JSON.stringify(A)); } catch { /* sin sitio o en privado */ } if (N) { clearTimeout(reloj); reloj = setTimeout(sube, 500); } };
  const copia = a => limpia(JSON.parse(JSON.stringify(a)));
  const sinVacios = a => { const b = copia(a); b.e.forEach(s => { s.js = s.js.filter(p => !vacio(p)); }); return b; };
  const lazo = k => { try { return JSON.parse(localStorage.getItem('nube:' + k)); } catch { return null; } };
  const ata = (k, x) => { try { if (x) localStorage.setItem('nube:' + k, JSON.stringify(x)); else localStorage.removeItem('nube:' + k); } catch { /* en privado */ } };
  function sube() {
    clearTimeout(reloj); reloj = 0; if (!N || !A) return;
    const b = sinVacios(A), c = Nube.cambios(N.base, b); if (!c.campos.length) return;
    N.base = b; Nube.escribe(N.id, c, N.meta?.jugadas).catch(e => { console.warn('nube', e); di('No se ha podido guardar en la base de datos. Lo apuntado sigue en este dispositivo.'); });
  }
  // Lo último que la base de datos ha confirmado: al volver, lo que falte respecto a eso se sube otra vez.
  const confirma = b => { ata(id(A), { id: N.id, llave: N.llave, mia: N.mia, base: b }); };
  function suelta() { if (!N) return; if (reloj) sube(); N.fin(); N = null; }
  function conecta() {
    const k = id(A), x = Nube.lista() && lazo(k); if (!x || N?.id === x.id) return;
    suelta(); const n = N = { ...x, base: limpia(x.base) || sinVacios(A), meta: null, fin() {} };
    sube();
    n.fin = Nube.oye(x.id, (d, subiendo) => {
      if (N !== n) return;
      if (!d) { n.fin(); N = null; ata(k, null); return C.repinta(); }
      n.meta = { directo: d.directo, estado: d.estado, jugadas: d.jugadas || [] };
      if (reloj) return sube();
      const a = limpia(Nube.vuelve(d)); if (!a) return;
      const igual = n.pintada && JSON.stringify(sinVacios(A)) === JSON.stringify(a) && n.pintada === d.estado + d.directo; n.pintada = d.estado + d.directo;
      n.base = copia(a); if (!subiendo) confirma(n.base); if (igual) return; A = a; try { localStorage.setItem(caja(k), JSON.stringify(A)); } catch { /* en privado */ }
      suave();
    }, e => { console.warn('nube', e); di('Sin conexión con la base de datos. Lo apuntado se guarda en este dispositivo.'); });
  }
  // No se repinta mientras alguien escribe o tiene abierta la ficha de un jugador.
  function suave() { if ($('#ventana').open || $('#main').contains(document.activeElement) && /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)) pendiente = true; else { pendiente = false; C.repinta(); } }
  addEventListener('pagehide', () => { if (reloj) sube(); });
  document.addEventListener('focusout', () => setTimeout(() => pendiente && suave(), 350));
  // Lo que se apunte mientras se crea cuenta como cambio sobre lo enviado; si no, la respuesta lo borraría.
  let creando = null;
  const comparte = directo => creando ||= crea(directo).finally(() => { creando = null; });
  async function crea(directo) { if (N) return N; const k = id(A), x = await Nube.crea(sinVacios(A), nuevaDe(A), directo); ata(k, x); if (A && id(A) === k) conecta(); return N; }
  const nuevaDe = a => limpia({ j: a.j, l: a.l, v: a.v });
  // Actas de prueba retiradas a petición del organizador. Solo el dispositivo que las creó puede borrarlas de la base, así que la app
  // deja de enseñarlas; en ese dispositivo su copia se aparta, para que no reaparezca ni estorbe si esos equipos juegan de verdad.
  const RETIRADAS = ['8dgxgdsxrsshnhu5ftnk', 'e8g4zcexxm7kdcbb6tub'];
  try {
    for (const c of Object.keys(localStorage).filter(c => c.startsWith('nube:'))) {
      const k = c.slice(5); if (!RETIRADAS.includes(lazo(k)?.id)) continue;
      for (const q of [caja(k), c]) { const t = localStorage.getItem(q); if (t) localStorage.setItem('retirada:' + q, t); localStorage.removeItem(q); }
    }
  } catch { /* en privado */ }
  const borradores = () => { try { return Object.keys(localStorage).filter(k => k.startsWith('acta:')).map(k => lee(k.slice(5))).filter(Boolean); } catch { return []; } };

  const suma = (s, k) => s.js.reduce((n, p) => n + (Array.isArray(p[k]) ? p[k].length : p[k]), 0);
  const td = (a, i) => a.conc ? (a.conc - 1 === i ? 0 : 2) : suma(a.e[i], 't');
  const calav = p => p.k.reduce((a, b) => a + b, 0);
  // Extras de la plantilla: 1 independiente, 2 fichaje, 3 mercenario, 4 estrella.
  const mil = n => n ? (n * 1000).toLocaleString('es-ES') : '0';
  const TIPOS = ['', 'Independiente', 'Fichaje', 'Mercenario', 'Jugador estrella'];
  const raza = (a, i) => RAZAS[C.eq(i ? a.v : a.l).raza] || { rr: 60, pos: [], est: [] };
  const precio = (a, i, k) => k === 'crr' ? 2 * raza(a, i).rr : k === 'vso' && raza(a, i).sob || [...TECNICO, ...INCENTIVOS].find(x => x[0] === k)[3];
  // Cuentas previas al partido (reglamento, página 41): fichajes, diferencia de valoración, incentivos y plegarias.
  function cuentas(a) {
    const de = (i, f) => a.e[i].js.filter(p => f(p.x)).reduce((n, p) => n + p.cos, 0), lista = (i, l) => l.reduce((n, [k]) => n + (a.e[i][k] || 0) * precio(a, i, k), 0);
    const t = [0, 1].map(i => { const fijo = de(i, x => x === 2) + lista(i, TECNICO), inc = de(i, x => x > 2) + lista(i, INCENTIVOS) + (a.e[i].vcc || 0); return { fijo, inc, v: (a.e[i].val || 0) + fijo - (a.e[i].crr || 0) * raza(a, i).rr }; });
    return t.map((x, i) => { const o = t[1 - i], ayuda = Math.max(0, o.v - x.v), gasto = x.fijo + Math.max(0, x.inc - ayuda); return { ...x, ayuda, gasto, plegarias: Math.max(0, Math.floor((o.v + o.inc - x.v - x.inc) / 50)), pasa: a.e[i].ti !== null && gasto > a.e[i].ti }; });
  }
  const final = (s, a = A) => s.tf ?? (s.ti !== null && s.rec !== null ? Math.max(0, s.ti - cuentas(a)[a.e.indexOf(s)].gasto) + s.rec : null);
  const compras = (a, i, fijo) => [...a.e[i].js.filter(p => fijo ? p.x === 2 : p.x > 2).map(p => `${p.nom}${p.x === 4 ? '' : ` (${p.x === 3 ? 'mercenario, ' : ''}${p.pos})`}, ${p.cos}K`), ...(fijo ? TECNICO : INCENTIVOS).filter(([k]) => a.e[i][k]).map(([k, t]) => `${a.e[i][k] > 1 ? `${a.e[i][k]} × ` : ''}${t}, ${a.e[i][k] * precio(a, i, k)}K`), ...(!fijo && a.e[i].vcc ? [`Cartas especiales, ${a.e[i].vcc}K`] : [])];
  const vacia = a => !a.conc && a.e.every(s => s.js.every(p => !partes(p).length && p.x !== 1) && !s.ot.length);
  const fase = a => a.e[0].fin || a === A && N?.meta?.estado === 'enviada' ? 2 : a.e[0].ini || a === A && N || !vacia(a) ? 1 : 0;
  const gano = (a, i) => Math.sign(td(a, i) - td(a, 1 - i));
  // Lo que sale de los dados, según el reglamento de la liga (páginas 42 a 45). Si no hay dado apuntado, no toca lo escrito a mano.
  function calcula() {
    const e = A.e;
    if (e[0].dp && e[1].dp) { const h = e.map(s => s.dp + (s.ffi || 0)); A.ent = h[0] + h[1]; e.forEach((s, i) => { const o = h[1 - i]; s.fama = h[i] > 2 * o ? 2 : h[i] > o ? 1 : 0; }); }
    e.forEach(s => { if (s.vta && e[0].fin) s.dt = 6; });
    const gana = i => e[i].dt ? (e[i].dt + (e[i].vpa || 0) + (e[i].fama || 0) + (gano(A, i) >= 0 ? 1 : 0) + (A.j ? 0 : 1)) * 10 : 0;
    if (!A.conc) e.forEach((s, i) => { if (s.dt) s.rec = gana(i); });
    else if (e[0].dt || e[1].dt) { e[A.conc - 1].rec = 0; e[2 - A.conc].rec = gana(0) + gana(1); }   // quien concede cede sus ganancias
    e.forEach((s, i) => { if (s.df && s.ffi !== null) { const g = gano(A, i), d = Math.sign(s.df - s.ffi); s.ff = Math.max(0, s.ffi + (g > 0 ? Math.max(0, d) : g ? Math.min(0, d) : d)); } });
  }
  const jornada = a => a.j ? `Jornada ${a.j}` : 'Play-off';
  const partes = p => [p.t && `${p.t} TD`, p.p && `${p.p} ${p.p === 1 ? 'pase' : 'pases'}`, p.i && `${p.i} INT`, p.m && 'MVP', ...p.hc.map(h => `H+(${h})`), ...p.hr.map(h => `H−(${h})`), p.sec, p.k.length && `Calaveras: ${calav(p)}`, p.sub && `Sube: ${p.sub}`].filter(Boolean);
  const vacio = p => !partes(p).length && !p.x;
  // Plantilla de la hoja (sin los lesionados, que llevan un «+» en lugar del número) más lo que se añada a mano.
  function gente(i) {
    const e = C.eq(i ? A.v : A.l), js = A.e[i].js;
    const hoja = e.jugadores.filter(j => /^\d+$/.test(j.num)).map(j => ({ hoja: j, p: js.find(p => p.n === j.num && p.nom === j.nombre) || { n: j.num, nom: j.nombre } }));
    return [...hoja, ...js.filter(p => !hoja.some(h => h.p === p)).sort((x, y) => (+x.n || 99) - (+y.n || 99) || (x.nom < y.nom ? -1 : 1)).map(p => ({ p }))];
  }
  const ficha = (n, nom, x = quien?.x, i = lado) => { const js = A.e[i].js; let p = js.find(q => q.n === n && q.nom === nom); if (!p) js.push(p = { n, nom, p: 0, i: 0, t: 0, m: 0, hc: [], hr: [], k: [], sec: '', sub: '', r: [], x: x ? 1 : 0, pos: '', cos: 0 }); return p; };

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

  const clima = (a, boton = '') => { const t = a.e[0].cli, n = cual2(t); return t ? `<div class="clima c${n}"><svg viewBox="0 0 48 48" aria-hidden="true">${ICONO[n]}</svg><p><b>${CLIMAS[n][0]}</b><small>${CLIMAS[n][1]}</small></p>${boton}</div>` : boton && `<div class="clima"><p><b>Sin tirada de clima</b></p>${boton}</div>`; };
  const cartel = (a, boton) => { const { esc, logo, eq } = C, u = (e, g) => `<div>${logo(e, g)}<b>${esc(e.nombre)}</b></div>`;
    return `<div class="cartel">${u(eq(a.l))}<div><small>${jornada(a)}</small><span class="num">${td(a, 0)} – ${td(a, 1)}</span><small>Heridas ${suma(a.e[0], 'hc')} – ${suma(a.e[1], 'hc')}</small></div>${u(eq(a.v), 1)}</div>${clima(a, boton)}`; };

  function elegir() {
    const { esc, D, eq, logo } = C, b = borradores(), tiene = new Set(b.map(id)), pend = D.partidos.filter(m => !m.jugado);
    const f = (a, sub) => `<a class="par" data-par="${esc(id(a))}" href="#acta/${esc(id(a))}"><span>${logo(eq(a.l))}${esc(eq(a.l).nombre)}</span><span class="num">VS<small>${sub}</small></span><span>${logo(eq(a.v), 1)}${esc(eq(a.v).nombre)}</span></a>`;
    const op = `<option value="">Elige equipo</option>` + [...D.equipos].sort((x, y) => x.nombre.localeCompare(y.nombre, 'es')).map(e => `<option value="${esc(e.id)}">${esc(e.nombre)}</option>`).join('');
    if (Nube.lista()) enNube();
    return `<h2>Acta de partido</h2><p class="nota arriba">Elige tu partido, inícialo y ve apuntando mientras jugáis. Al acabar, finalízalo: la app te lleva por las tiradas del final y se lo envías al organizador.</p>
${b.length ? `<section class="jor"><h3>Empezadas en este dispositivo</h3>${b.map(a => f(a, 'Seguir')).join('')}</section>` : ''}
${[...new Set(pend.map(m => m.jornada))].map(j => `<section class="jor"><h3>Jornada ${+j}</h3>${pend.filter(m => m.jornada === j).map(m => ({ j, l: m.local, v: m.visitante })).filter(a => !tiene.has(id(a))).map(a => f(a, 'Crear acta')).join('') || '<p class="nota">Ya las tienes todas empezadas.</p>'}</section>`).join('')}
<section class="jor"><h3>Play-off u otro partido</h3><div class="campos"><label>Local<select id="otroL">${op}</select></label><label>Visitante<select id="otroV">${op}</select></label></div><p class="fila"><button class="pri" data-a="otro">Crear acta</button></p><p class="aviso" id="otroAviso" role="status"></p></section>${Nube.lista() ? '<div id="enNube"><p class="aviso">Buscando partidos finalizados…</p></div>' : ''}`;
  }
  const deNube = d => { const a = RETIRADAS.includes(d.id) ? null : limpia(Nube.vuelve(d)); return a && { a, id: d.id, directo: d.directo, estado: d.estado, jugadas: [...(Array.isArray(d.jugadas) ? d.jugadas : []), ...a.e.flatMap((s, e) => s.ot.map(o => ({ ...o, e, ms: +o.id.slice(0, 13) })))], ms: d.cambiada?.toMillis?.() || 0 }; };
  // Un directo que lleva dos horas sin moverse se da por olvidado y deja de anunciarse; si alguien apunta algo, vuelve.
  // Si además no tiene ni una jugada, a los diez minutos: casi siempre es que alguien pulsó sin querer.
  const reciente = x => x && Date.now() - x.ms < (x.jugadas.length || x.a.e[0].ini ? 120 : 10) * 60e3;
  const finalizado = x => x.estado === 'enviada' || x.a.e[0].fin > 0;
  const enVivo = x => x.directo && !finalizado(x) && reciente(x);
  // Un partido acabado se anuncia como finalizado durante un día.
  const deHoy = x => finalizado(x) && (x.directo || x.estado === 'enviada') && Date.now() - x.ms < 24 * 3600e3;
  // Actas guardadas en la app, para enseñarlas en el calendario.
  const guardadas = new Map();
  const apuntaG = l => { for (const x of [...l].sort((p, q) => p.ms - q.ms)) if (x.estado === 'enviada') guardadas.set(id(x.a), { id: x.id, tl: td(x.a, 0), tv: td(x.a, 1) }); };
  async function enNube() {
    let h; const { esc, eq, logo } = C;
    try {
      const l = (await Nube.busca('estado', 'enviada')).map(deNube).filter(Boolean).sort((x, y) => y.ms - x.ms), v = vivos;
      const mia = x => lazo(id(x.a))?.id === x.id;
      l.filter(mia).forEach(x => { const p = document.querySelector(`[data-par="${id(x.a)}"]`), s = p?.parentNode; p?.remove(); if (s && !s.querySelector('.par')) s.remove(); });
      const f = x => `<a class="par" href="#directo/${esc(x.id)}"><span>${logo(eq(x.a.l))}${esc(eq(x.a.l).nombre)}</span><span class="num">${td(x.a, 0)} – ${td(x.a, 1)}<small>${jornada(x.a)}</small><small>${x.estado === 'enviada' ? 'Ver acta' : 'Seguir'}</small></span><span>${logo(eq(x.a.v), 1)}${esc(eq(x.a.v).nombre)}</span></a>`;
      h = (v.length ? `<section class="jor"><h3>En directo ahora</h3>${v.map(f).join('')}</section>` : '') + `<section class="jor"><h3>Partidos finalizados</h3>${l.map(f).join('') || '<p class="nota">Todavía no hay ninguna.</p>'}</section>`;
    } catch { h = '<p class="aviso">No se han podido cargar los partidos finalizados. Comprueba la conexión.</p>'; }
    const x = $('#enNube'); if (x) x.innerHTML = h;
  }

  let quiere = false, antes = -1, cand = [new Set(), new Set()], tras = null;
  const llave = (n, nom) => `${n}|${nom}`;
  const opciones = (a, b, v, t = n => n) => `<option value="">Elige</option>` + Array.from({ length: b - a + 1 }, (_, i) => `<option value="${a + i}"${v === a + i ? ' selected' : ''}>${t(a + i)}</option>`).join('');
  const climaDado = () => `<div class="tira"><button class="pri" data-a="dadoC">Tirar 2D6</button><label>O apunta vuestra tirada<select data-t="cli">${opciones(2, 12, A.e[0].cli, n => `${n}: ${CLIMAS[cual2(n)][0]}`)}</select></label></div>`;
  const TITULO = { f: 'Fichar un jugador', m: 'Contratar un mercenario', e: 'Contratar una estrella', t: 'Equipo técnico', v: 'Incentivos' };
  const PROPIO = { Berserker: 'Berseker Nórdico', Orco: 'Línea Orco' };   // así los llama la hoja de equipo
  const cabe = (i, pos) => { const r = raza(A, i).pos.find(x => x[0] === pos), hay = gente(i).filter(x => x.hoja ? [pos, PROPIO[pos]].includes(x.hoja.posicion) : x.p.pos === pos).length; return [hay, r?.[2] || FICHAS[pos]?.[5] || 16]; };
  // Dorsales sin dueño: también cuentan los lesionados, que lo conservan.
  const libres = i => { const de = new Set([...C.eq(i ? A.v : A.l).jugadores.map(j => String(/^\d+$/.test(j.num) ? +j.num : j.dorsal)), ...A.e[i].js.map(p => p.n)]); return [...Array(16)].map((_, n) => String(n + 1)).filter(n => !de.has(n)); };
  // Atributos y habilidades del puesto (o de la estrella) de alguien que no está en la hoja de equipo.
  function suFicha(nom, x, hab) {
    const f = FICHAS[nom]; if (!f) return '';
    const solo = x === 3 && !/Solitario/.test(f[4]) ? 'Solitario (4+)' : '';
    return `<dl class="atr">${['MO', 'FU', 'AG', 'AR'].map((k, n) => `<div><dt>${k}</dt><dd class="num">${f[n]}</dd></div>`).join('')}</dl><p class="habs">${C.esc([solo, f[4]].filter(Boolean).join(', ')) || (hab ? '' : 'Sin habilidades de inicio')}${hab ? `${solo || f[4] ? ', ' : ''}<b>${C.esc(hab)}</b>` : ''}</p>`;
  }
  function pintaPuesto() {
    const { i, q } = tienda, pos = raza(A, i)[q === 'e' ? 'est' : 'pos'][+$('#coPos')?.value]?.[0], d = $('#coFicha'); if (!d || !pos) return;
    const [hay, max] = q === 'e' ? [0, 1] : cabe(i, pos);
    d.innerHTML = `${suFicha(pos, { f: 2, m: 3, e: 4 }[q])}${q === 'e' ? '' : `<p class="${hay >= max ? 'sale' : 'nota'}">${hay >= max ? `Ya tiene ${hay} en este puesto y el máximo es ${max}.` : `Tiene ${hay} de ${max} en este puesto.`}</p>`}`;
  }
  let tienda = null;   // { i: equipo, q: apartado }
  function resumenCompras(i) {
    const { esc, eq } = C, c = cuentas(A)[i], s = A.e[i], ex = s.js.filter(p => p.x > 1), l = [...TECNICO, ...INCENTIVOS].filter(([k]) => s[k]);
    return `<div class="compras"><h4>${esc(eq(i ? A.v : A.l).nombre)}</h4><ul>${ex.map(p => `<li><span>${esc(p.nom)}<small>${esc([TIPOS[p.x], p.pos, `${mil(p.cos)}`].filter(Boolean).join('. '))}</small></span><button class="pel" data-a="fuera2" data-e="${i}" data-n="${esc(p.n)}" data-nom="${esc(p.nom)}">Quitar</button></li>`).join('')}${l.map(([k, t]) => `<li><span>${s[k] > 1 ? `${s[k]} × ` : ''}${t}<small>${mil(s[k] * precio(A, i, k))}</small></span></li>`).join('')}${s.vcc ? `<li><span>Cartas especiales<small>${mil(s.vcc)}</small></span></li>` : ''}</ul>
<p class="nota">${[`Valoración ${mil(c.v)}`, c.ayuda && `tiene ${mil(c.ayuda)} gratis para incentivos por la diferencia`, c.gasto && `gasta ${mil(c.gasto)} de su tesoro`, c.plegarias && `${c.plegarias === 1 ? '1 tirada' : `${c.plegarias} tiradas`} en Plegarias a Nuffle`].filter(Boolean).join(', ')}.</p>${c.pasa ? `<p class="sale">Se pasa: solo tiene ${mil(s.ti)} en el tesoro.</p>` : ''}<button class="sec" data-a="compra" data-e="${i}">Añadir fichaje o incentivo</button></div>`;
  }
  function compra() {
    const { esc, eq } = C, { i, q } = tienda, d = $('#ventana'), R = raza(A, i), s = A.e[i], op = (l, mas = 0) => l.map(([t, c], n) => `<option value="${n}">${esc(t)}: ${mil(c + mas)}</option>`).join('');
    const filas = l => l.map(([k, t, max, , nota]) => `<div class="paso"><span>${t}<small>${mil(precio(A, i, k))}${nota ? `. ${nota}` : ''}</small></span><button data-a="cuanto" data-k="${k}" data-d="-1" aria-label="Quitar ${t}">−</button><b class="num">${s[k] || 0}</b><button data-a="cuanto" data-k="${k}" data-d="1" aria-label="Añadir ${t}">+</button></div>`).join('');
    const c = cuentas(A)[i], ya = s.js.filter(p => p.x > 1);
    d.innerHTML = `<div class="tit"><h3>${q ? TITULO[q] : esc(eq(i ? A.v : A.l).nombre)}</h3><button class="sec" data-a="${q ? 'compra' : 'cierra'}" data-e="${i}">${q ? 'Atrás' : 'Listo'}</button></div>${!q ? Object.entries(TITULO).map(([k, t]) => `<button class="sec grande" data-a="tienda" data-q="${k}">${t}</button>`).join('')
      : q === 'e' ? `<label>Jugador<select id="coPos">${op(R.est)}</select></label><div id="coFicha"></div><button class="pri" data-a="ficha">Añadir</button><p class="nota">Hasta dos por partido.</p>`
        : q === 't' ? filas(TECNICO.filter(x => x[0] !== 'cme' || !R.sinMedico)) : q === 'v' ? `${filas(INCENTIVOS.filter(x => x[0] !== 'vmo' || R.mor))}<label>Cartas especiales: cuánto cuestan en total (miles)<input type="number" inputmode="numeric" data-cartas value="${s.vcc || ''}"></label>`
          : `<label>Puesto<select id="coPos">${op(R.pos, q === 'm' ? 30 : 0)}</select></label><div id="coFicha"></div><label>Nombre<input id="coNom" maxlength="60"></label><label>Número<select id="coNum">${libres(i).map(n => `<option>${n}</option>`).join('') || '<option value="*">No queda ninguno libre</option>'}</select></label>${q === 'm' ? '<label class="marca"><input type="checkbox" id="coExtra">Con una habilidad más (+50.000)</label><label id="coHabL" hidden>Qué habilidad<input id="coHab" maxlength="60"></label>' : ''}<button class="pri" data-a="ficha">Añadir</button><p class="nota">Juega este partido y queda en el acta. La plantilla del equipo solo cambia cuando se actualiza su hoja en el Drive.</p>`}
<p class="aviso" id="coDi" role="status"></p>${q && 'fme'.includes(q) && ya.length ? `<p class="nota">Ya añadidos: ${esc(ya.map(p => `${p.nom}${p.x === 4 ? '' : ` (${p.pos})`}`).join(', '))}.</p>` : ''}<p class="nota">En total: fichajes ${mil(c.fijo)}, incentivos ${mil(c.inc)}${c.ayuda ? `, de los que ${mil(Math.min(c.ayuda, c.inc))} salen gratis por la diferencia de valoración` : ''}.${c.pasa ? ' Se pasa de lo que hay en el tesoro.' : ''}</p>`;
    pintaPuesto(); vista = 'compra'; if (!d.open) d.showModal();
  }
  // Antes de iniciar: clima y público. Nada se guarda ni se ve hasta pulsar «Iniciar el partido».
  function previa(aviso) {
    const { esc, eq } = C, e = A.e, nom = i => esc(eq(i ? A.v : A.l).nombre), hin = e[0].dp && e[1].dp;
    return `${cartel(A)}${aviso}<section class="paso1"><h3>1. Fichajes e incentivos</h3><p class="nota">Solo si los hay. Caben todos los que hagan falta.</p>${[0, 1].map(resumenCompras).join('')}</section>
<section class="paso1"><h3>2. Tirada de clima</h3>${e[0].cli ? `<p class="sale">Ha salido ${e[0].cli}: ${CLIMAS[cual2(e[0].cli)][0].toLowerCase()}.</p>` : ''}${climaDado()}</section>
<section class="paso1"><h3>3. Público y FAMA</h3><p class="nota">2D6 más el Fan Factor de cada equipo. Hace falta para la tesorería del final.</p>${hin ? `<p class="sale">${mil(A.ent)} espectadores. ${e[0].fama || e[1].fama ? `FAMA +${e[0].fama || e[1].fama} para ${nom(e[0].fama ? 0 : 1)}.` : 'FAMA 0 para los dos.'}</p>` : ''}<p class="fila"><button class="sec" data-a="dadoP">Tirar por los dos</button></p><div class="campos">${[0, 1].map(i => `<label>${nom(i)} (2D6)<select data-t="dp" data-e="${i}">${opciones(2, 12, e[i].dp)}</select></label>`).join('')}</div></section>
<section class="paso1">${Nube.lista() ? `<label class="marca"><input type="checkbox" data-t="directo"${quiere ? ' checked' : ''}>Retransmitirlo en directo</label>` : ''}<p class="fila"><button class="pri grande" data-a="empieza">Iniciar el partido</button></p><p class="aviso" id="dichoI" role="status"></p><p class="nota">Hasta que lo inicies no se guarda nada ni lo ve nadie.</p></section><p class="fila"><a class="sec bot" href="#acta">Volver sin iniciarlo</a></p>`;
  }
  const mvps = i => A.e[i].js.filter(p => p.m).length, tope = i => A.conc ? (A.conc - 1 === i ? 0 : 2) : 1;
  const nivel = n => [6, 16, 31, 51, 76, 176].filter(x => n >= x).length, suma5 = p => p.p + 2 * p.i + 3 * p.t + 2 * p.hc.length + 5 * p.m;
  // Puntos de estrella: los de la hoja (cero si es un fichaje de hoy), los que lleva con este partido y cuántos niveles sube.
  function puntos({ hoja, p }, i) {
    const e = C.eq(i ? A.v : A.l); if (!hoja && p.x !== 2) return null;
    const de = hoja ? hoja.pe : 0, a = A.j && e.hojaJornada >= A.j || !p.hc ? de : de + suma5(p);
    return { de, a, n: A.j && e.hojaJornada >= A.j ? p.r?.length || 0 : nivel(a) - nivel(de) };
  }
  const marcaPE = x => x ? `<span class="pts"><span><b class="num">${x.de}</b>${x.a > x.de ? ` <b class="num mas">${x.a}</b>` : ''}</span><small>PE</small></span>` : '';
  // Quién cruza un nivel de experiencia con lo de este partido. Si la hoja ya lo incluye, solo lo que esté apuntado.
  const suben = i => {
    return gente(i).filter(x => x.p.hc && !x.p.hr.some(h => h > 14)).map(x => ({ ...x, ...puntos(x, i) })).filter(x => x.n > 0); };
  const estrella = r => { const a = Math.floor(r / 10), b = r % 10, t = a + b; return `${a} y ${b}: ${t < 10 ? 'habilidad nueva' : ['+1 MO o +1 AR, o habilidad', '+1 AG, o habilidad', '+1 FU, o habilidad'][t - 10]}${a === b ? '. Dobles: puede ser secundaria' : ''}`; };
  function concede(x) {
    if (A.conc) { const s = A.e[A.conc - 1]; s.ff = s.rec = null; }
    A.conc = x; A.e.forEach(s => { s.df = null; });
    if (x) { const s = A.e[x - 1]; s.js.forEach(p => { p.m = 0; }); s.rec = 0; if (s.ffi !== null) s.ff = Math.max(0, s.ffi - 1); }
  }
  function cierreDe(i) {
    const { esc, eq, foto, logo } = C, s = A.e[i], e = eq(i ? A.v : A.l), g = gano(A, i), pierde = A.conc - 1 === i, gs = gente(i), c = cand[i];
    const cara = (p, h, sub, mas = '') => `<div class="premio">${foto({ ...h, num: p.n, nombre: p.nom, posicion: h?.posicion || p.pos }, e)}<span><b>${esc(p.nom)}</b><small>${sub}</small></span>${mas}</div>`;
    const yo = p => `data-e="${i}" data-n="${esc(p.n)}" data-nom="${esc(p.nom)}"`;
    const mvp = gs.filter(x => x.p.m).map(({ hoja, p }) => cara(p, hoja, 'MVP del partido, 5 PE', `<button class="pel" data-a="quitaM" ${yo(p)}>Cambiar</button>`)).join('')
      + (pierde ? '<p class="nota">Al conceder, su MVP pasa al rival.</p>' : mvps(i) < tope(i) ? `<p class="nota">Marca tres candidatos y la app sortea. Si ya lo habéis sorteado con dados, marca solo al ganador.</p><div class="cands">${gs.filter(x => !x.p.m && !(x.hoja?.baja && A.j === e.hojaJornada + 1)).map(({ p }) => `<button aria-pressed="${c.has(llave(p.n, p.nom))}" data-a="cand" ${yo(p)}>${esc(p.n)}. ${esc(p.nom)}</button>`).join('')}</div><p class="fila"><button class="pri" data-a="sortea" data-e="${i}"${c.size === 1 || c.size === 3 ? '' : ' disabled'}>${c.size === 1 ? 'Darle el MVP' : c.size === 3 ? 'Sortear el MVP' : 'Faltan candidatos'}</button></p>` : '');
    const resultado = g > 0 ? 'victoria' : g ? 'derrota' : 'empate', tira = (k, a, b, t) => `<div class="tira"><button class="sec" data-a="dadoT" data-k="${k}" data-e="${i}">${s[k] ? 'Repetir' : 'Tirar'} ${t}</button><label>O apunta vuestra tirada<select data-t="${k}" data-e="${i}">${opciones(a, b, s[k])}</select></label></div>`;
    const teso = `${tira('dt', 1, 6, '1D6')}${s.dt ? `<p class="sale">${[`Dado ${s.dt}`, s.fama && `FAMA ${s.fama}`, s.vpa && `patrocinador ${s.vpa}`, g >= 0 && `${resultado} 1`, !A.j && 'play-off 1'].filter(Boolean).join(' + ')}${pierde ? '. Sus ganancias van al rival.' : `. Recaudación: ${mil(s.rec)}${final(s) === null ? '' : `. Tesoro final: ${mil(final(s))}`}`}</p>` : ''}${g > 0 ? '<p class="nota">Por ganar, puedes repetir la tirada una vez.</p>' : ''}${s.vta ? '<p class="nota">Compraste al taquillero: cuenta como un 6.</p>' : ''}${s.fama === null ? '<p class="nota">Falta la FAMA: apúntala en «Más datos del acta».</p>' : ''}`;
    const fama = pierde ? `<p class="nota">Al conceder, pierde 1 de Fan Factor sin tirar: se queda en ${s.ff ?? '–'}. Si concedió por no tener jugadores suficientes, corrígelo en «Más datos del acta».</p>` : `${tira('df', g > 0 ? 3 : 2, g > 0 ? 18 : 12, g > 0 ? '3D6' : '2D6')}${s.df ? `<p class="sale">Ha salido ${s.df} con Fan Factor ${s.ffi}: ${s.ff > s.ffi ? 'sube a' : s.ff < s.ffi ? 'baja a' : 'se queda en'} ${s.ff}.</p>` : ''}`;
    const sub = suben(i).map(({ hoja, p, de, a, n }) => `${cara(p, hoja, `${a === de ? '' : `De ${de} a ${a} PE. `}${n === 1 ? 'Una tirada' : `${n} tiradas`}`)}${Array.from({ length: n }, (_, k) => `<p class="sale">${p.r[k] ? `${estrella(p.r[k])}. ` : ''}<button class="${p.r[k] ? 'pel' : 'sec'}" data-a="dadoS" data-k="${k}" ${yo(p)}>${p.r[k] ? 'Repetir' : 'Tirar 2D6'}</button></p>`).join('')}<label class="largo">Qué se lleva<input data-sube maxlength="120" ${yo(p)} value="${esc(p.sub)}" placeholder="Por ejemplo, Placar"></label>`).join('') || `<p class="nota">Nadie sube de nivel${mvps(i) || pierde ? '' : ' de momento. El MVP puede cambiarlo'}.</p>`;
    return `<section class="cierre"><h3>${logo(e)}${esc(e.nombre)}</h3><h4>1. MVP</h4>${mvp}<h4>2. Tesorería</h4>${teso}<h4>3. Fama (Fan Factor)</h4>${fama}<h4>4. Subidas</h4>${sub}</section>`;
  }
  let masDatos = false;
  function cierre() {
    const { esc, eq } = C, env = N?.meta?.estado === 'enviada';
    const eqq = i => { const s = A.e[i], e = eq(i ? A.v : A.l); return `<section><h3>${esc(e.nombre)}</h3><div class="campos">${NUMS.map(([k, t]) => `<label>${t}<input type="number" inputmode="numeric" data-c="${i}.${k}" value="${s[k] ?? ''}"${k === 'tf' ? ` placeholder="${final(s) ?? ''}"` : ''}></label>`).join('')}</div>${TXT.map(([k, t]) => `<label class="largo">${t}<textarea rows="2" maxlength="600" data-c="${i}.${k}">${esc(s[k])}</textarea></label>`).join('')}</section>`; };
    return `<div class="campos"><label>¿Alguien concedió?<select data-c="conc"><option value="0">No</option>${[1, 2].map(n => `<option value="${n}"${A.conc === n ? ' selected' : ''}>Concede ${esc(eq(n === 1 ? A.l : A.v).nombre)}</option>`).join('')}</select></label></div>
<div class="divs">${cierreDe(0)}${cierreDe(1)}</div><details class="mas" id="masDatos"${masDatos ? ' open' : ''}><summary>Más datos del acta<small>Entrada, valoración, tesoro, adquisiciones, incentivos y observaciones</small></summary><div class="campos"><label>Entrada de público (miles)<input type="number" inputmode="numeric" data-c="ent" value="${A.ent ?? ''}"></label></div><div class="divs">${eqq(0)}${eqq(1)}</div></details><div id="repaso">${repaso()}</div>
${env ? '<div class="enviada"><b>Acta guardada</b><p>La puede ver todo el mundo en «Partidos». Puedes corregir lo que quieras, aquí y en cada equipo: se cambia para todos.</p></div>' : ''}<p class="fila">${env ? '' : '<button class="pri" data-a="enviar">Guardar el acta en la app</button>'}${pdfs(env)}<button class="sec" data-a="cronica">Escribir la crónica</button><button class="sec" data-a="ver">Ver el acta completa</button>${env ? '' : '<button class="sec" data-a="reabre">Volver al partido</button>'}</p><p class="aviso" id="dicho" role="status"></p>`;
  }
  function editar() {
    const { esc, eq, foto } = C, tab = (n, t) => `<button role="tab" aria-selected="${lado === n}" data-a="lado" data-n="${n}">${esc(t)}</button>`, f = fase(A);
    if (tras !== id(A)) { tras = id(A); antes = -1; hecho = ''; cand = [new Set(), new Set()]; masDatos = quiere = false; }
    if (f === 2 && antes !== 2) lado = 2; else if (f !== 2 && lado === 2) lado = 0;
    antes = f;
    // El mismo partido ya se está retransmitiendo desde otro sitio: se avisa para no empezar una segunda acta sin querer.
    const otra = !N && vivos.find(y => id(y.a) === id(A)), aviso = otra ? `<div class="repaso"><b>Este partido ya se está retransmitiendo</b><p>Esa acta se abrió en otro móvil, en el ordenador o en otro navegador, y solo se puede cambiar o cerrar desde allí. Lo que apuntes aquí irá en un acta distinta.</p><p><a href="#directo/${esc(otra.id)}">Ver el directo</a></p></div>` : '';
    if (!f) return previa(aviso);
    let c;
    if (lado < 2) {
      const e = eq(lado ? A.v : A.l);
      c = `<ul class="gente">${gente(lado).map(({ hoja, p }) => { const x = p.hc ? partes(p) : []; const pt = puntos({ hoja, p }, lado); return `<li><button data-a="jugador" data-n="${esc(p.n)}" data-nom="${esc(p.nom)}">${foto({ ...hoja, num: p.n, nombre: p.nom, posicion: hoja?.posicion || p.pos }, e)}<span><b>${esc(p.nom)}</b><small>${esc(hoja ? hoja.posicion : [TIPOS[p.x], p.pos].filter(Boolean).join('. '))}${hoja?.baja && A.j === e.hojaJornada + 1 ? '. Según su hoja, se pierde este partido' : ''}</small>${x.length ? `<span class="marcas">${x.map(t => `<i>${esc(t)}</i>`).join('')}</span>` : ''}${pt?.n > 0 && !p.sub ? `<b class="sube">${pt.n > 1 ? `${pt.n} subidas pendientes` : 'Subida pendiente'}</b>` : ''}</span>${marcaPE(pt)}</button></li>`; }).join('')}</ul>
<div class="campos otro"><label>Nº<input id="masN" inputmode="numeric" maxlength="3"></label><label>Independiente<input id="masNom" maxlength="60" placeholder="Nombre"></label><button class="sec" data-a="mas">Añadir</button></div><p class="fila"><button class="sec" data-a="compra" data-e="${lado}">Fichaje, estrella, mercenario o incentivo</button></p>`;
    } else c = cierre();
    const m = N?.meta, nube = !Nube.lista() ? '' : `<div class="nube">${m?.directo ? '<p><b class="vivo">En directo</b> Lo que apuntes se ve al momento.</p>' : ''}<p class="fila"><button class="sec" data-a="invita">Rellenarla entre los dos</button><button class="sec" data-a="directo">${m?.directo ? 'Parar el directo' : 'Retransmitir en directo'}</button>${m?.directo ? '<button class="pri" data-a="siguenos">Pasar el enlace del directo</button>' : ''}</p><p class="aviso" id="dichoN" role="status"></p></div>`;
    const nada = f === 1 && vacia(A), anula = `<button class="${seguro ? 'pri' : nada ? 'sec' : 'pel'}" data-a="borrar">${seguro ? '¿Seguro? Pulsa otra vez' : 'Anular este partido'}</button><span class="aviso" id="dichoB" role="status"></span>`;
    const ots = f === 1 ? A.e.flatMap((s, e) => s.ot.map(o => ({ ...o, e }))).sort((x, y) => x.id < y.id ? 1 : -1) : [];
    if (f === 1) c += `${ots.length ? `<section class="sueltas"><h3>Otras jugadas apuntadas</h3><ul>${ots.map(o => `<li><i style="background-image:url(img/directo/${o.k}.jpg)"></i><span>${esc(deOtra(o))}<small>${esc([enTurno(o.tu), o.k !== 'pat' && eq(o.e ? A.v : A.l).nombre].filter(Boolean).join('. '))}</small></span><button class="pel" data-a="otQuita" data-id="${o.id}">Quitar</button></li>`).join('')}</ul></section>` : ''}<div class="mesa">${hecho ? `<p role="status">Apuntado: ${esc(hecho)}</p>` : ''}${turno()}<button class="pri" data-a="otras">Otra jugada</button></div>`;
    return `${cartel(A, f ? '<button data-a="clima">Cambiar clima</button>' : '')}${f === 1 ? `<p class="fila"><button class="pri" data-a="acaba">Finalizar el partido</button>${nada ? anula : ''}</p>` : ''}${aviso}${f === 2 && N?.meta?.estado === 'enviada' ? '' : nube}<div class="tabs${f === 1 ? ' dos' : ''}" role="tablist">${f === 2 ? tab(2, 'Cerrar el acta') : ''}${tab(0, eq(A.l).nombre)}${tab(1, eq(A.v).nombre)}</div>${f === 1 ? c.replace('<div class="mesa">', `${nada ? '' : `<p class="fila anula">${anula}</p>`}<div class="mesa">`) : c + `<p class="fila anula">${anula}</p>`}`;
  }
  // Parte y turno: opcional. Se queda puesto y se apunta con cada jugada.
  let hecho = '', de = null, vista = '';
  const turno = () => { const t = A.e[0].tur; return t ? `<div class="turno"><button data-a="tur" data-d="-1" aria-label="Turno anterior">−</button><p><b>Turno ${t % 10}</b><small>${parte(t)}</small></p><button data-a="tur" data-d="1" aria-label="Turno siguiente">+</button></div>` : '<button class="sec" data-a="tur" data-d="1">Apuntar el turno</button>'; };
  const tira16 = k => `<i style="background-image:url(img/directo/${k}.jpg)"></i>`;
  function otras(k) {
    const { esc, eq } = C, d = $('#ventana'), o = OTRAS[k], tit = t => `<div class="tit"><h3>${esc(t)}</h3><button class="sec" data-a="${k ? 'otras' : 'cierra'}">${k ? 'Atrás' : 'Cerrar'}</button></div>`;
    vista = 'otras';
    d.innerHTML = !k ? `${tit(de ? `¿Qué ha hecho ${de.nom}?` : 'Otra jugada')}<div>${turno()}</div><div class="tiles">${Object.entries(OTRAS).filter(([x]) => !de || x !== 'pat').map(([x, y]) => `<button data-a="ot" data-k="${x}">${tira16(x)}<span>${y.t}</span></button>`).join('')}</div>`
      : k === 'pat' ? `${tit('¿Qué ha salido en la patada inicial?')}<div class="cands">${PATADAS.map((t, n) => `<button data-a="otPon" data-k="pat" data-d="${n + 1}">${t}</button>`).join('')}</div>`
        : `${tit(o.t)}<p>¿Quién?</p>${[0, 1].map(i => `<h4>${esc(eq(i ? A.v : A.l).nombre)}</h4><div class="cands">${o.s ? `<button data-a="otPon" data-k="${k}" data-e="${i}">El equipo</button>` : ''}${gente(i).map(({ p }) => `<button data-a="otPon" data-k="${k}" data-e="${i}" data-n="${esc(p.n)}" data-nom="${esc(p.nom)}">${esc(p.n)}. ${esc(p.nom)}</button>`).join('')}</div>`).join('')}`;
    d.scrollTop = 0; if (!d.open) d.showModal();
  }
  function otPon(k, i, n = '', nom = '', d = 0) {
    const o = { id: Date.now() + 'abcdefghijklmnopqrstuvwxyz'[dado(26) - 1] + 'abcdefghijklmnopqrstuvwxyz'[dado(26) - 1], k, n, nom, d, tu: A.e[0].tur || 0 };
    A.e[i].ot.push(o); hecho = deOtra(o); guarda(); $('#ventana').close();
  }
  function repaso() {
    const f = [], n = i => C.eq(i ? A.v : A.l).nombre;
    for (const i of [0, 1]) {
      if (!mvps(i) && !(A.conc && A.conc - 1 === i)) f.push(`Falta el MVP de ${n(i)}.`);
      if (A.e[i].rec === null) f.push(`Falta la recaudación de ${n(i)}.`);
      if (A.e[i].ff === null) f.push(`Falta la tirada de fama (Fan Factor) de ${n(i)}.`);
      if (suben(i).some(x => !x.p.sub)) f.push(`Faltan subidas de ${n(i)}.`);
      if (suma(A.e[i], 'hr') > suma(A.e[1 - i], 'hc')) f.push(`${n(i)} recibe más heridas de las que causa ${n(1 - i)}.`);
    }
    return f.length ? `<div class="repaso"><b>Antes de enviarla, repasa:</b><ul>${f.map(x => `<li>${C.esc(x)}</li>`).join('')}</ul></div>` : '';
  }

  // El acta entera, con las mismas columnas que la hoja oficial.
  const filas = s => s.js.filter(p => !vacio(p)).sort((x, y) => (+x.n || 99) - (+y.n || 99));
  const heridas = p => [...p.hc.map(h => `H+(${h})`), ...p.hr.map(h => `H−(${h})`), p.sec].filter(Boolean).join(' ');
  const datos = (s, a, k, v) => [['Tesoro inicial', k(s.ti)], ['Recaudación', k(s.rec)], ['Tesoro final', k(final(s, a))], ['FF inicial', v(s.ffi)], ['FF final', v(s.ff)], ['FAMA', v(s.fama)]];
  function completa(a, botones, medio = '') {
    const { esc, eq } = C, k = n => n === null ? '–' : `${n}K`, v = n => n ?? '–';
    const t = i => { const s = a.e[i], e = eq(i ? a.v : a.l), js = filas(s);
      return `<section class="hoja"><h3>${esc(e.nombre)}</h3><p>${esc(`${i ? 'Visitante' : 'Local'}. ${e.entrenador}, ${e.raza}. Valoración ${k(s.val)}`)}</p>
<dl>${datos(s, a, k, v).map(([x, y]) => `<div><dt>${x}</dt><dd>${y}</dd></div>`).join('')}</dl>
<div class="desliza"><table><thead><tr><th class="i">Nº</th><th class="i">Jugador</th><th>Pase</th><th>INT</th><th>TD</th><th>MVP</th><th class="i">Heridas</th><th>Calav.</th><th class="i">Subidas</th></tr></thead><tbody>${js.map(p => `<tr><td class="i">${esc(p.n)}</td><td class="i">${esc(p.nom)}</td><td>${p.p || ''}</td><td>${p.i || ''}</td><td>${p.t || ''}</td><td>${p.m ? 'X' : ''}</td><td class="i">${esc(heridas(p))}</td><td>${calav(p) || ''}</td><td class="i">${esc(p.sub)}</td></tr>`).join('') || '<tr><td class="i" colspan="9">Sin nada apuntado</td></tr>'}</tbody></table></div>
${[['Adquisiciones', 1], ['Incentivos', 0]].map(([t, f]) => [t, compras(a, i, f)]).filter(x => x[1].length).map(([t, l]) => `<p><b>${t}:</b> ${esc(l.join('; '))}</p>`).join('')}${TXT.filter(([x]) => s[x]).map(([x, y]) => `<p><b>${y}:</b> ${esc(s[x])}</p>`).join('')}</section>`; };
    return `${cartel(a)}${medio}<p class="nota arriba">${a.ent === null ? '' : `Entrada: ${a.ent}K. `}${a.conc ? esc(`Partido concedido por ${eq(a.conc === 1 ? a.l : a.v).nombre}. `) : ''}H+: herida causada. H−: herida recibida.</p><div class="divs hojas">${t(0)}${t(1)}</div><p class="fila noimp">${botones}</p><p class="aviso noimp" id="dicho" role="status"></p>`;
  }

  function ventana() {
    const d = $('#ventana'), p = ficha(quien.n, quien.nom), { esc } = C;
    // El contador es lo que se añade ahora; lo apuntado antes se dice aparte, para que no parezca que lo nuevo ya está puesto.
    const era = quien.era ||= { t: p.t, p: p.p, i: p.i };
    const paso = (k, t) => { const ya = Math.min(era[k], p[k]), mas = p[k] - ya; return `<div class="paso"><span>${t}${ya ? `<small>Ya lleva ${ya} <button class="pel" data-a="menosYa" data-k="${k}" aria-label="Quitar uno ya apuntado: ${t}">Quitar uno</button></small>` : ''}</span><button data-a="menos" data-k="${k}" aria-label="Quitar ${t}"${mas ? '' : ' disabled'}>−</button><b class="num${mas ? ' suma' : ''}">${mas ? `+${mas}` : 0}</b><button data-a="mas1" data-k="${k}" aria-label="Sumar ${t}">+</button></div>`; };
    const her = (k, t) => `<label>${t}<select data-h="${k}"><option value="">Añadir (resultado del 1D16)</option>${Array.from({ length: 16 }, (_, i) => `<option value="${i + 1}">${i + 1}: ${GRAV(i + 1)}</option>`).join('')}</select></label>${p[k].length ? `<p class="marcas">${p[k].map((h, i) => `<button data-a="quita" data-k="${k}" data-i="${i}" aria-label="Quitar ${GRAV(h)}, ${h}">${h}: ${GRAV(h)} ✕</button>`).join('')}</p>` : ''}`;
    vista = 'jugador'; const pt = puntos({ hoja: C.eq(lado ? A.v : A.l).jugadores.find(j => j.num === p.n && j.nombre === p.nom), p }, lado);
    d.innerHTML = `<div class="tit"><h3>${esc(p.n)}. ${esc(p.nom)}</h3>${marcaPE(pt)}<button class="pri" data-a="cierra">Listo</button></div>${p.x > 1 ? suFicha(p.x === 4 ? p.nom : p.pos, p.x, p.hab) : ''}${pt?.n > 0 && !p.sub ? '<p><b class="sube">Subida pendiente</b> Se tira al finalizar el partido.</p>' : ''}${fase(A) === 1 ? `<div>${turno()}</div>` : ''}${paso('t', 'Touchdowns')}${paso('p', 'Pases')}${paso('i', 'Intercepciones')}
${her('hc', 'Heridas causadas (H+)')}${her('hr', 'Heridas recibidas (H−)')}
${p.hr.some(h => h > 10) ? `<label>Qué secuela o lesión<input data-h="sec" maxlength="80" value="${esc(p.sec)}" placeholder="Por ejemplo, −1 MO"></label>` : ''}
<label>Calaveras (Trofeo Ayusín-Lombardi)<select data-h="k"><option value="">Añadir bloqueo fallado</option>${CAL.map(([t, n]) => `<option value="${n}">${t}: ${n} ${n === 1 ? 'punto' : 'puntos'}</option>`).join('')}</select></label>${p.k.length ? `<p class="marcas">${p.k.map((n, i) => `<button data-a="quita" data-k="k" data-i="${i}" aria-label="Quitar ${n} puntos">${n} ${n === 1 ? 'punto' : 'puntos'} ✕</button>`).join('')}</p>` : ''}
${fase(A) === 1 ? '<button class="sec" data-a="otras" data-de="1">Otra jugada de este jugador</button>' : ''}${fase(A) === 2 ? `<label>Subida<input data-h="sub" maxlength="120" value="${esc(p.sub)}" placeholder="Por ejemplo, Placar"></label>` : ''}${p.x ? '<p><button class="pel" data-a="fuera">Quitar a este jugador del acta</button></p>' : ''}`;
    if (!d.open) d.showModal();
  }
  const cierra = () => { if (!A) return; A.e.forEach(s => { s.js = s.js.filter(p => !vacio(p)); }); if (fase(A)) guarda(); C.repinta(); };
  const di = t => { const x = $('#dicho') || $('#dichoN'); if (x) x.textContent = t; };
  const diN = t => { const x = $('#dichoN'); if (x) x.textContent = t; };

  // Crónica: se puede retocar antes de mandarla. «Otra versión» cambia la redacción, no los hechos.
  let cro = null;
  function cronica(a, jugadas, enl) {
    cro = { a, jugadas, enl, n: 0 }; quien = null;
    $('#ventana').innerHTML = `<div class="tit"><h3>Crónica del partido</h3><button class="sec" data-a="croFin">Cerrar</button></div><p class="nota arriba">Los hechos salen del acta. Puedes cambiar lo que quieras antes de enviarla.</p><textarea id="cro" rows="16" aria-label="Texto de la crónica"></textarea><p class="fila"><button class="pri" data-a="croManda">Enviar por WhatsApp</button><button class="sec" data-a="croOtra">Otra versión</button><button class="sec" data-a="croCopia">Copiar</button></p><p class="aviso" id="croDi" role="status"></p>`;
    redacta(); if (!$('#ventana').open) $('#ventana').showModal();
  }
  // Puesto del partido en el calendario y resultados anteriores de cada equipo, para la crónica.
  function contexto(a) {
    const ps = C.D.partidos, n = ps.findIndex(m => m.jornada === a.j && m.local === a.l && m.visitante === a.v);
    const previos = [a.l, a.v].map(q => ps.filter(m => m.jugado && (!a.j || m.jornada < a.j) && (m.local === q || m.visitante === q)).map(m => { const d = (m.tdL - m.tdV) * (m.local === q ? 1 : -1); return d > 0 ? 'v' : d ? 'd' : 'e'; }));
    return n < 0 ? { previos } : { turno: n, previos };
  }
  const redacta = () => { const { a, jugadas, enl, n } = cro; $('#cro').value = Cronica.escribe({ a, e: [C.eq(a.l), C.eq(a.v)], td: [td(a, 0), td(a, 1)], jugadas, version: n, ...contexto(a) }) + (enl ? `\n\nActa completa: ${enl}` : ''); $('#cro').scrollTop = 0; };
  async function manda(t) {
    if (M) return M.comparte(t);
    if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    location.href = 'https://wa.me/?text=' + encodeURIComponent(t);
  }
  const sitio = () => location.origin + location.pathname, nombres = a => `${C.eq(a.l).nombre} - ${C.eq(a.v).nombre}`;
  async function conNube(fn) {
    diN('Conectando…');
    try { await comparte(false); await fn(); diN(''); } catch (e) { console.warn('nube', e); diN('No se ha podido conectar. Comprueba la conexión y vuelve a intentarlo. Lo apuntado sigue en este dispositivo.'); }
  }
  // Un partido iniciado se guarda también en la base de datos, sin anunciarlo: así queda el orden y el turno de cada jugada.
  const comparteYa = () => { if (Nube.lista() && A && !N && A.e[0].ini && !A.e[0].fin) comparte(false).then(() => C.repinta()).catch(e => console.warn('nube', e)); };
  addEventListener('online', comparteYa);
  const pon = campos => Nube.escribe(N.id, { campos: Object.entries(campos).map(([k, v]) => [[k], v]) });

  async function envia() {
    if (Nube.lista()) {
      di('Guardando…');
      try { await comparte(false); sube(); await Promise.race([pon({ estado: 'enviada', directo: false }), new Promise((_, no) => setTimeout(no, 12000))]); N.meta = { ...N.meta, estado: 'enviada', directo: false }; return C.repinta(); }
      catch (e) { console.warn('nube', e); di('No se ha podido guardar: no hay conexión. Lo apuntado sigue en este dispositivo; vuelve a intentarlo.'); return; }
    }
    const u = await enlace(A), t = resumen(A);
    manda(`${t}\n${u}`);
  }

  // Acta en PDF: enviarla (WhatsApp o lo que tenga el móvil) o guardarla.
  const pdfs = (pri = true) => `<button class="${pri ? 'pri' : 'sec'}" data-a="pdfManda">Enviar por WhatsApp en PDF</button><button class="sec" data-a="pdfGuarda">Guardar en PDF</button>`;
  async function pdf(a, envia) {
    if (M ? M.version() < 5 : C.enApk) return di('Para el PDF hay que actualizar la app: el enlace está abajo del todo en la portada.');
    di('Preparando el PDF…');
    try {
      const { hazPDF } = await import('./pdf.js'), es = [C.eq(a.l), C.eq(a.v)], k = n => n === null ? '–' : `${n}K`, v = n => n ?? '–', cli = a.e[0].cli;
      const b = await hazPDF({ liga: `${C.D.edicion} Liga de Blood Bowl`.trim(), jornada: jornada(a), marcador: [td(a, 0), td(a, 1)], heridas: [suma(a.e[0], 'hc'), suma(a.e[1], 'hc')],
        notas: [cli && `Clima: ${CLIMAS[cual2(cli)][0]}.`, a.ent !== null && `Entrada: ${a.ent}K.`, a.conc && `Partido concedido por ${es[a.conc - 1].nombre}.`, 'H+: herida causada. H–: herida recibida.'].filter(Boolean).join(' '),
        equipos: es.map((e, i) => { const s = a.e[i]; return { nombre: e.nombre, sub: `${i ? 'Visitante' : 'Local'}. ${e.entrenador}, ${e.raza}. Valoración ${k(s.val)}`, logo: e.logo, datos: datos(s, a, k, v), filas: filas(s).map(p => [p.n, p.nom, p.p || '', p.i || '', p.t || '', p.m ? 'X' : '', heridas(p).replaceAll('−', '–'), calav(p) || '', p.sub]),
          textos: [['Adquisiciones', compras(a, i, 1).join('; ')], ['Incentivos', compras(a, i, 0).join('; ')], ...TXT.map(([x, y]) => [y, s[x]])].filter(x => x[1]) }; }) });
      const n = `Acta ${jornada(a)} ${es[0].nombre} - ${es[1].nombre}.pdf`.replace(/[^\p{L}\p{N} .\-]/gu, '');
      if (M) { M.archivo(await new Promise(si => { const r = new FileReader(); r.onload = () => si(r.result.split(',')[1]); r.readAsDataURL(b); }), n, envia); return di(''); }
      const f = new File([b], n, { type: 'application/pdf' });
      if (envia && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: n }); return di(''); } catch (e) { if (e.name === 'AbortError') return di(''); if (e.name === 'NotAllowedError') return di('El PDF ya está listo. Pulsa otra vez para enviarlo.'); } }
      const u = URL.createObjectURL(b), x = document.createElement('a'); x.href = u; x.download = n; x.click(); setTimeout(() => URL.revokeObjectURL(u), 60e3);
      di(envia ? 'PDF guardado en Descargas. Este navegador no puede enviarlo solo: adjúntalo tú en WhatsApp.' : 'PDF guardado en Descargas.');
    } catch (e) { console.warn('pdf', e); di('No se ha podido hacer el PDF. Comprueba la conexión y vuelve a intentarlo.'); }
  }

  // Directo: marcador, jugadas según se apuntan y el acta debajo.
  const deOtra = x => x.k === 'pat' ? `Patada inicial${x.d ? `: ${PATADAS[x.d - 1]}` : ''}` : x.nom ? `${x.nom} ${OTRAS[x.k].f}` : OTRAS[x.k].t;
  const frase = x => OTRAS[x.k] ? deOtra(x) : ({ t: `¡Touchdown de ${x.nom}!`, p: `Pase completado de ${x.nom}`, i: `Intercepción de ${x.nom}`, m: `${x.nom}, MVP del partido`, hc: `${x.nom} causa una herida: ${GRAV(x.d).toLowerCase()}`, hr: `${x.nom} cae: ${GRAV(x.d).toLowerCase()}`, k: `${x.nom} falla un bloqueo con calavera` })[x.k];
  const buenas = l => l.map(x => ({ ms: entre(x?.ms, 0, 9e15) || 0, e: x?.e === 1 ? 1 : 0, k: x?.k, n: txt(x?.n, 4), nom: txt(x?.nom, 60), d: entre(x?.d, 0, 16) || 0, tu: entre(x?.tu, 0, 44) || 0 })).filter(x => Object.hasOwn(OTRAS, x.k) || ['t', 'p', 'i', 'm', 'hc', 'hr', 'k'].includes(x.k)).sort((a, b) => a.ms - b.ms);
  const puestoDe = (a, x) => a.e[x.e].js.find(p => p.nom === x.nom && p.pos)?.pos;
  let son = null;
  function suena(td) { if (!son) return; const t = son.currentTime; (td ? [523, 659, 784, 1047] : [880]).forEach((f, i) => { const o = son.createOscillator(), g = son.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.25, t + i * .14); g.gain.exponentialRampToValueAtTime(.001, t + i * .14 + .3); o.connect(g).connect(son.destination); o.start(t + i * .14); o.stop(t + i * .14 + .32); }); navigator.vibrate?.(td ? [120, 60, 240] : 90); }
  // Cada dispositivo recuerda qué jugadas ha visto de los últimos partidos que ha seguido.
  const cual = y => `${y.ms}${y.k}${y.nom}`;
  const vistos = () => { try { return JSON.parse(localStorage.getItem('vistos')) || {}; } catch { return {}; } };
  function porVer(i, l) { const w = vistos()[i]; if (!w) { if (!document.hidden) ve(i, l); return []; } const h = new Set(w); return l.filter(y => !h.has(cual(y))); }
  function ve(i, l) { const w = vistos(); delete w[i]; w[i] = l.map(cual); for (const k of Object.keys(w).slice(0, -6)) delete w[k]; try { localStorage.setItem('vistos', JSON.stringify(w)); } catch { /* en privado */ } }
  // Hasta tres jugadas salen una a una; si se ha perdido más, primero el resumen en orden y luego las tres últimas.
  function alDia(l) {
    ve(V.id, V.x.jugadas);
    if (l.length < 4) return encola(l);
    cola = []; encola([{ resumen: l }, ...l.slice(-3)]);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && V?.x) { const l = porVer(V.id, V.x.jugadas); if (l.length) alDia(l); } });
  function avisa(x) { if (son && self.Notification?.permission === 'granted') navigator.serviceWorker?.ready.then(r => r.showNotification(frase(x), { body: `${nombres(V.x.a)}: ${td(V.x.a, 0)} – ${td(V.x.a, 1)}`, icon: 'img/logo-192.png', tag: 'directo' })).catch(() => {}); }
  const hasta = x => { const l = V.x.jugadas, n = l.findIndex(y => cual(y) === cual(x)), c = e => l.filter((y, i) => i > n && y.k === 't' && y.e === e).length; return `${td(V.x.a, 0) - c(0)} – ${td(V.x.a, 1) - c(1)}`; };
  function resume(l) {
    const a = V.x.a, c = $('#canto'), m = [0, 0], de = new Set(l.map(cual)), IMG = { t: 'td', p: 'pase', i: 'intercepcion', m: 'mvp', hc: 'herida', hr: 'herida', k: 'calavera' };
    const f = V.x.jugadas.map(y => { if (y.k === 't') m[y.e]++; return { y, mar: `${m[0]} – ${m[1]}` }; }).filter(z => de.has(cual(z.y)));
    c.className = 'resumen'; c.innerHTML = `<div class="ev-r"><b>Mientras no estabas</b><p>${l.length} jugadas, en orden. Toca para seguir.</p><ol>${f.map(({ y, mar }) => `<li><i style="background-image:url(img/directo/${/^h/.test(y.k) && y.d > 14 ? 'muerte' : IMG[y.k] || y.k}.jpg)"></i><span>${C.esc(frase(y))}<small>${new Date(y.ms).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}. ${C.esc(C.eq(y.e ? a.v : a.l).nombre)}</small></span>${y.k === 't' ? `<span class="num">${mar}</span>` : ''}</li>`).join('')}</ol></div>`;
    c.hidden = false; clearTimeout(c.t);
  }
  // Las jugadas que llegan juntas salen de una en una; se cierran solas o al tocarlas.
  let cola = [], pres = null;
  function sigue() { const c = $('#canto'); clearTimeout(c.t); if (pres && V) return pasa(); pres = null; const x = V && cola.shift(); if (x) x.pres ? presenta(x.pres) : x.resumen ? resume(x.resumen) : anuncia(x); else { cola = []; c.hidden = true; } }
  const encola = l => { cola.push(...l); if ($('#canto').hidden) sigue(); };
  $('#canto').addEventListener('click', e => { if (e.target.closest('[data-a=salta]')) { pres = null; cola = cola.filter(x => !x.pres); } sigue(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#canto').hidden) sigue(); });
  // Presentación del partido: estadio, público, clima y los jugadores uno a uno. Sale sola la primera vez; un toque pasa a lo siguiente.
  function presenta(a) {
    const es = [C.eq(a.l), C.eq(a.v)], t = a.e[0].cli, esc = C.esc;
    const plantel = i => { const e = es[i], hoja = e.jugadores.filter(j => /^\d+$/.test(j.num) && !(j.baja && a.j === e.hojaJornada + 1)), ya = new Set(hoja.map(j => `${j.num}|${j.nombre}`));
      return [...hoja, ...a.e[i].js.filter(p => p.x && !ya.has(`${p.n}|${p.nom}`)).map(p => ({ num: p.n, nombre: p.nom, posicion: p.pos, otro: TIPOS[p.x] }))]; };
    const fichas = i => { const l = plantel(i); return [{ ms: 2600, c: 'p-eq', h: `<div class="ev-img" style="background-image:url(img/portada/portada.jpg)"></div><div class="p-c">${C.logo(es[i])}<b>${esc(es[i].nombre)}</b><small>${esc(`${es[i].raza}. Entrena ${es[i].entrenador}`)}</small></div>` },
      ...l.map((j, n) => ({ ms: n === l.length - 1 ? 1900 : 1250, c: `p-jug${n % 2 ? ' dos' : ''}`, h: `<div class="p-luz"></div>${C.foto(j, es[i])}<div class="p-n"><span class="num">${/^\d+$/.test(j.num) ? j.num : '★'}</span><div><b>${esc(j.nombre)}</b><small>${esc([j.otro, j.posicion].filter(Boolean).join('. '))}</small></div></div><span class="p-de">${C.logo(es[i])}${n + 1} de ${l.length}</span>` }))]; };
    pres = { n: -1, l: [
      { ms: 4200, c: 'p-vs', h: `<div class="ev-img" style="background-image:url(img/portada/portada.jpg)"></div><div class="p-c"><small>${esc(`${C.D.edicion} Liga de Blood Bowl`.trim())}. ${jornada(a)}</small><div class="p-dos"><div>${C.logo(es[0])}<b>${esc(es[0].nombre)}</b></div><i>VS</i><div>${C.logo(es[1], 1)}<b>${esc(es[1].nombre)}</b></div></div></div>` },
      { ms: 4200, c: 'p-pub', h: `<div class="ev-img" style="background-image:url(img/directo/grada.jpg)"></div><div class="p-c abajo">${a.ent ? `<b class="p-cifra" data-hasta="${a.ent * 1000}">0</b><small>aficionados en las gradas, y pocos vienen a ver deporte</small>` : '<b>La grada ruge</b><small>Pocos vienen a ver deporte</small>'}</div>` },
      ...(t ? [{ ms: 3200, c: `p-cli clima c${cual2(t)}`, h: `<div class="p-c"><svg viewBox="0 0 48 48" aria-hidden="true">${ICONO[cual2(t)]}</svg><b>${CLIMAS[cual2(t)][0]}</b><small>${CLIMAS[cual2(t)][1]}</small></div>` }] : []),
      ...fichas(0), ...fichas(1),
      { ms: 2600, c: 'p-fin', h: '<div class="ev-img" style="background-image:url(img/directo/pat.jpg)"></div><div class="p-c abajo"><b>¡A jugar!</b></div>' }] };
    pasa();
  }
  function pasa() {
    const c = $('#canto'), x = pres.l[++pres.n]; clearTimeout(c.t);
    if (!x) { pres = null; return sigue(); }
    c.className = 'pres ' + x.c; c.innerHTML = `${x.h}<button class="p-salta" data-a="salta">Saltar</button>`; c.hidden = false; c.t = setTimeout(pasa, x.ms);
    const k = c.querySelector('[data-hasta]');
    if (k) { const fin = +k.dataset.hasta, t0 = performance.now(), va = () => { const q = Math.min(1, (performance.now() - t0) / 1900); k.textContent = Math.round(fin * (1 - (1 - q) ** 3)).toLocaleString('es-ES'); if (q < 1 && k.isConnected) requestAnimationFrame(va); }; va(); }
  }
  const PRES = 'presentados', yaPres = i => { try { const l = JSON.parse(localStorage.getItem(PRES)) || [], es = l.includes(i); if (!es) localStorage.setItem(PRES, JSON.stringify([...l.slice(-30), i])); return es; } catch { return true; } };
  function anuncia(x) {
    const a = V.x.a, i = x.e ? a.v : a.l, e = C.eq(i), muere = (x.k === 'hr' || x.k === 'hc') && x.d > 14, c = $('#canto');
    const [img, gran] = { t: ['td', '¡Touchdown!'], p: ['pase', '¡Pase!'], i: ['intercepcion', '¡Intercepción!'], m: ['mvp', 'MVP'], hc: ['herida', '¡Herida!'], hr: ['herida', '¡Al suelo!'], k: ['calavera', '¡Calavera!'] }[x.k] || [x.k, OTRAS[x.k].g];
    const pasa = OTRAS[x.k] ? deOtra(x) : x.k === 'k' ? `${x.nom} falla el bloqueo` : x.k === 'hc' ? `${x.nom} causa: ${GRAV(x.d).toLowerCase()}` : x.k === 'hr' ? `${x.nom}: ${GRAV(x.d).toLowerCase()}` : x.nom;
    c.className = 'j-' + x.k; c.innerHTML = `<div class="ev-img" style="background-image:url(img/directo/${muere ? 'muerte' : img}.jpg)"></div>${x.k === 't' ? `<div class="papel">${Array.from({ length: 36 }, (_, n) => `<i style="left:${n * 37 % 100}%;animation-delay:${(n * 53 % 100) / 90}s;background:${['#ffd84d', '#fff', '#c2242f', '#a5d610'][n % 4]}"></i>`).join('')}</div>` : ''}<div class="ev-t"><b>${muere ? '¡Muerto!' : gran}</b><div class="ev-j">${x.nom ? C.foto({ num: x.n, nombre: x.nom, foto: e.jugadores.find(y => y.nombre === x.nom)?.foto, posicion: puestoDe(a, x) }, e) : ''}<span>${C.esc(pasa)}<small>${C.esc([x.k !== 'pat' && e.nombre, enTurno(x.tu)].filter(Boolean).join('. '))}</small></span></div><div class="ev-m">${C.logo(C.eq(a.l))}<span class="num">${hasta(x)}</span>${C.logo(C.eq(a.v), 1)}</div></div>`;
    c.hidden = false; clearTimeout(c.t); c.t = setTimeout(sigue, x.k === 't' || muere ? 5500 : OTRAS[x.k] ? 3200 : 3800);
    suena(x.k === 't');
  }
  function directo(resto) {
    const i = resto.slice(1), { esc, foto, eq } = C;
    if (!Nube.lista() || !/^[a-z0-9]{16,40}$/.test(i)) return '<h2>Este enlace no es válido</h2><p>Pide que te lo envíen otra vez.</p>';
    if (V?.id !== i) {
      V?.fin(); const v = V = { id: i, x: undefined, vistas: null, fin() {} };
      v.fin = Nube.oye(i, d => { if (V !== v) return; v.x = d && deNube({ id: i, ...d }); let nuevas = [];
        if (v.x) { v.x.jugadas = buenas(v.x.jugadas); nuevas = porVer(i, v.x.jugadas); v.nuevas = new Set(nuevas.map(cual)); }
        C.repinta(); if (v.x && !document.hidden && v.x.a.e[0].ini && enVivo(v.x) && !yaPres(i)) encola([{ pres: v.x.a }]); if (nuevas.length) { if (document.hidden) avisa(nuevas[nuevas.length - 1]); else alDia(nuevas); }
        for (const n of ['td', 'pase', 'intercepcion', 'mvp', 'herida', 'muerte', 'calavera', 'grada', ...Object.keys(OTRAS)]) if (!v.cargadas) new Image().src = `img/directo/${n}.jpg`; v.cargadas = true; }, () => { if (V === v && v.x === undefined) { v.x = false; C.repinta(); } });
    }
    if (V.x === undefined) return '<p class="aviso">Conectando con el partido…</p>';
    if (V.bor === 2) return '<p class="aviso" role="status">Borrando el acta…</p>';
    if (V.bor === 3) return '<h2>No se ha podido confirmar el borrado</h2><p role="alert">No hay conexión con la base de datos.</p><p class="fila"><button class="pri" data-a="bor2">Volver a intentarlo</button></p>';
    if (!V.x) return V.x === null ? '<h2>Este partido ya no está</h2><p>Quien lo creó ha borrado el acta.</p>' : '<h2>No se ha podido conectar</h2><p>Comprueba la conexión y vuelve a abrir el enlace.</p>';
    const { a, jugadas, estado } = V.x, suya = lazo(id(a))?.id === V.id, mio = finalizado(V.x) && suya, m = [0, 0], l = jugadas.map(y => { if (y.k === 't') m[y.e]++; return { ...y, mar: y.k === 't' ? `${m[0]} – ${m[1]}` : '' }; }).reverse(), enV = enVivo(V.x);
    return `${suya && !finalizado(V.x) ? `<p><a class="pri bot" href="#acta/${esc(id(a))}">Volver a rellenar el acta</a></p>` : ''}<p class="estado">${enV ? '<b class="vivo">En directo</b>' : finalizado(V.x) ? `<b class="fin">Finalizado</b>${estado === 'enviada' ? '' : ' Están cerrando el acta.'}` : '<b>Acta sin terminar</b>'}${enV && a.e[0].tur ? ` ${enTurno(a.e[0].tur)}` : ''}</p>${completa(a, `${pdfs()}${mio ? `<a class="sec bot" data-a="corrige" href="#acta/${esc(id(a))}">Corregir el acta</a>` : ''}<button class="sec" data-a="cronicaV">Escribir la crónica</button>${mio && lazo(id(a)).mia ? (V.bor === 1 ? `<div class="borra" role="alertdialog" aria-labelledby="borP"><p id="borP"><b>¿Borrar esta acta del todo?</b> Desaparecerá para todo el mundo y no se puede recuperar.</p><p class="fila"><button class="pri" data-a="bor2">Sí, borrarla</button><button class="sec" data-a="bor0">No, dejarla</button></p></div>` : '<button class="pel" data-a="bor1">Borrar el acta</button>') : ''}`, `${enV ? `<p class="fila noimp"><button class="${M && !M.siguiendo(V.id) ? 'pri' : 'sec'}" data-a="avisos">${(M ? M.siguiendo(V.id) : son) ? 'Quitar los avisos' : M ? 'Avisarme aunque el móvil esté bloqueado' : 'Avisarme de cada jugada'}</button><button class="sec" data-a="presenta">Ver la presentación</button><button class="sec" data-a="pasaV">Pasar el enlace</button></p><p class="nota noimp" id="notaAvisos" role="status">${M ? (M.siguiendo(V.id) ? 'Te avisará de cada jugada hasta que acabe el partido, aunque bloquees el móvil o salgas de la app.' : '') : /Android/.test(navigator.userAgent) ? '¿Quieres avisos con el móvil bloqueado? Instala la última versión de la app, desde la portada.' : ''}</p>` : ''}${l.length ? `<section class="noimp jugadas"><h3>Jugadas</h3><ol>${l.map(y => `<li class="${y.k === 't' ? 'td' : ''}${V.nuevas?.has(cual(y)) ? ' nueva' : ''}">${y.nom ? foto({ num: y.n, nombre: y.nom, foto: eq(y.e ? a.v : a.l).jugadores.find(j => j.nombre === y.nom)?.foto, posicion: puestoDe(a, y) }, eq(y.e ? a.v : a.l)) : `<span class="foto"><img src="img/directo/${y.k}.jpg" alt=""></span>`}<span><b>${esc(frase(y))}</b><small>${new Date(y.ms).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}. ${esc([enTurno(y.tu), y.k !== 'pat' && eq(y.e ? a.v : a.l).nombre].filter(Boolean).join('. '))}</small></span>${y.mar ? `<span class="num">${y.mar}</span>` : ''}</li>`).join('')}</ol></section>` : enV ? '<p class="nota">Las jugadas irán saliendo aquí según se apunten.</p>' : ''}`)}`;
  }
  function unir(resto) {
    const m = /^=([a-z0-9]{16,40})\.([a-z0-9]{16,40})$/.exec(resto);
    if (!Nube.lista() || !m) return '<h2>Este enlace no es válido</h2><p>Pide que te lo envíen otra vez.</p>';
    if (C.uniendo !== resto) {
      C.uniendo = resto; C.malUnir = false;
      Nube.une(m[1], m[2]).then(x => new Promise((si, no) => { const fin = Nube.oye(m[1], d => { fin2(); const a = d && limpia(Nube.vuelve(d)); if (a) si([x, a]); else no(Error('no está')); }, no), fin2 = () => setTimeout(() => fin(), 0); }))
        .then(([x, a]) => { suelta(); const k = id(a), mio = lazo(k); if (mio?.id !== x.id) ata(k, x); A = a; try { localStorage.setItem(caja(k), JSON.stringify(a)); } catch { /* en privado */ } lado = 0; C.uniendo = null; location.replace('#acta/' + k); })
        .catch(e => { console.warn('nube', e); C.malUnir = true; C.repinta(); });
    }
    return C.malUnir ? '<h2>No se ha podido abrir el acta</h2><p>Comprueba la conexión y vuelve a abrir el enlace. Si sigue igual, pide que te lo envíen otra vez.</p>' : '<p class="aviso">Entrando en el acta…</p>';
  }

  // Primero se borra de la base de datos: si eso falla, el acta se queda aquí, porque este dispositivo es el único que puede cerrarla.
  async function borra() {
    const k = id(A), x = N, di = t => { const q = $('#dichoB'); if (q) q.textContent = t; };
    if (x) {
      di('Anulando…');
      const plazo = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('sin conexión')), 12000))]);
      try { if (x.mia) await plazo(Nube.borra(x.id)); }
      catch (e) { console.warn('nube', e); C.repinta(); return di('No se ha podido anular: no hay conexión con la base de datos. El acta sigue aquí; vuelve a intentarlo.'); }
      x.fin(); if (N === x) N = null; ata(k, null);
    }
    localStorage.removeItem(caja(k)); guardadas.delete(k); A = null; location.hash = 'acta';
  }
  // Borrar un acta ya finalizada: solo desde el dispositivo que la creó, que es lo que admite la base de datos.
  async function borraV() {
    const v = V, k = borraV.k = v.x ? id(v.x.a) : borraV.k; v.bor = 2; C.repinta();
    try { await Promise.race([Nube.borra(v.id), new Promise((_, no) => setTimeout(() => no(Error('sin conexión')), 12000))]); }
    catch (e) {
      console.warn('nube', e);
      // Al reintentar, el primer borrado puede haber llegado ya: entonces la base responde que no hay nada que borrar.
      if (!(v.otra && e.code === 'permission-denied')) { v.bor = 3; v.otra = true; return V === v && C.repinta(); }
    }
    if (N?.id === v.id) { N.fin(); N = null; } if (A && id(A) === k) A = null;
    ata(k, null); localStorage.removeItem(caja(k)); guardadas.delete(k);
    if (V === v) location.hash = 'acta';
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, p = quien && A && $('#ventana').open ? ficha(quien.n, quien.nom) : null;
    if (a !== 'borrar') seguro = false;
    if (a === 'otro') { const l = $('#otroL').value, v = $('#otroV').value; if (!l || !v || l === v) $('#otroAviso').textContent = 'Elige dos equipos distintos.'; else location.hash = `acta/0-${l}-${v}`; }
    else if (a === 'recibe') { A = C.recibida; guarda(); lado = 0; location.hash = 'acta/' + id(A); }
    else if (a === 'pdfManda' || a === 'pdfGuarda') pdf(V ? V.x.a : location.hash.startsWith('#acta=') ? C.recibida : sinVacios(A), a === 'pdfManda');
    else if (a === 'avisos' && M) { if (M.siguiendo(V.id)) M.deja(V.id); else M.sigue(V.id, C.eq(V.x.a.l).nombre, C.eq(V.x.a.v).nombre); }
    else if (a === 'avisos') { if (son) { son.close(); son = null; } else { son = new AudioContext(); suena(false); if (self.Notification?.permission === 'default') Notification.requestPermission(); } C.repinta(); }
    else if (a === 'corrige') A = null;
    else if (a === 'bor0' || a === 'bor1') { V.bor = +a[3]; C.repinta(); $(V.bor ? '[data-a=bor0]' : '[data-a=bor1]')?.focus(); }
    else if (a === 'bor2') borraV();
    else if (a === 'presenta') { cola = []; presenta(V.x.a); }
    else if (a === 'cronicaV') cronica(V.x.a, V.x.jugadas, enVivo(V.x) ? '' : `${sitio()}#directo/${V.id}`);
    else if (a === 'cronicaR') cronica(C.recibida, [], '');
    else if (a === 'croFin') $('#ventana').close();
    else if (a === 'croOtra') { cro.n++; redacta(); }
    else if (a === 'croManda') manda($('#cro').value.trim());
    else if (a === 'croCopia') navigator.clipboard.writeText($('#cro').value.trim()).then(() => { $('#croDi').textContent = 'Copiada. Pégala donde quieras.'; }, () => { $('#cro').select(); $('#croDi').textContent = 'No se ha podido copiar sola. El texto está seleccionado: cópialo tú.'; });
    else if (a === 'pasaV') manda(`${nombres(V.x.a)}, en directo:\n${sitio()}#directo/${V.id}`);
    else if (!A) return;
    else if (a === 'cronica') cronica(sinVacios(A), buenas(N?.meta?.jugadas || []), N?.meta?.estado === 'enviada' ? `${sitio()}#directo/${N.id}` : '');
    else if (a === 'invita') conNube(() => manda(`Rellena conmigo el acta de ${nombres(A)}:\n${sitio()}#unir=${N.id}.${N.llave}`));
    else if (a === 'directo') { const si = !N?.meta?.directo; conNube(async () => { await pon({ directo: si }); if (N.meta) N.meta.directo = si; C.repinta(); }); }
    else if (a === 'siguenos') manda(`${nombres(A)}, en directo:\n${sitio()}#directo/${N.id}`);
    else if (a === 'lado') { lado = +b.dataset.n; C.repinta(); $('[role=tab][aria-selected=true]')?.focus(); }
    else if (a === 'tur') {
      const l = turnos(A), n = l.indexOf(A.e[0].tur) + +b.dataset.d; A.e[0].tur = n < 0 ? null : l[Math.min(n, l.length - 1)]; hecho = ''; guarda();
      const abierta = $('#ventana').open; if (!abierta) C.repinta(); else if (vista === 'otras') otras(); else ventana();
      (abierta ? $('#ventana') : $('#main')).querySelector(`[data-a=tur][data-d="${b.dataset.d}"]`)?.focus({ preventScroll: true });
    }
    else if (a === 'compra') { quien = null; tienda = { i: +b.dataset.e, q: '' }; compra(); }
    else if (a === 'tienda') { tienda.q = b.dataset.q; compra(); }
    else if (a === 'cuanto') { const k = b.dataset.k, s = A.e[tienda.i], max = [...TECNICO, ...INCENTIVOS].find(x => x[0] === k)[2]; s[k] = Math.max(0, Math.min(max, (s[k] || 0) + +b.dataset.d)) || null; if (fase(A)) guarda(); const y = $('#ventana').scrollTop; compra(); $('#ventana').scrollTop = y; $(`#ventana [data-k=${k}][data-d="${b.dataset.d}"]`).focus({ preventScroll: true }); }
    else if (a === 'ficha') {
      const { i, q } = tienda, R = raza(A, i), [pos, c] = R[q === 'e' ? 'est' : 'pos'][+$('#coPos').value] || [], js = A.e[i].js, nom = q === 'e' ? pos : $('#coNom').value.trim(), mal = t => { $('#coDi').textContent = t; };
      if (!nom) { mal('Falta el nombre.'); return $('#coNom').focus(); }
      if (gente(i).some(x => x.p.nom === nom)) return mal(`${nom} ya está en la plantilla.`);
      if (q === 'e' && js.filter(p => p.x === 4).length > 1) return mal('El máximo son dos estrellas por partido.');
      const p = ficha(q === 'e' ? '★' : $('#coNum').value, nom, 1, i); Object.assign(p, { x: { f: 2, m: 3, e: 4 }[q], pos: q === 'e' ? '' : pos, hab: q === 'm' && $('#coExtra').checked ? $('#coHab').value.trim() : '', cos: c + (q === 'm' ? 30 + ($('#coExtra').checked ? 50 : 0) : 0) });
      if (fase(A)) guarda(); compra(); $('#coDi').textContent = `${nom} añadido.`;
    }
    else if (a === 'fuera2') { const s = A.e[+b.dataset.e]; s.js = s.js.filter(q => q.n !== b.dataset.n || q.nom !== b.dataset.nom); if (fase(A)) guarda(); C.repinta(); }
    else if (a === 'otras') { if (b.dataset.de && quien) { de = { ...quien, i: lado }; quien = null; } else if (!$('#ventana').open) { quien = null; de = null; } otras(); }
    else if (a === 'ot') { if (de) otPon(b.dataset.k, de.i, de.n, de.nom); else otras(b.dataset.k); }
    else if (a === 'otPon') { const { k, e: i, n, nom, d } = b.dataset; otPon(k, +i || 0, n, nom, +d || 0); if (k === 'pat' && PATADAS[d - 1] === 'Cambio de clima') $('#main [data-a=clima]')?.click(); }
    else if (a === 'otQuita') { A.e.forEach(s => { s.ot = s.ot.filter(o => o.id !== b.dataset.id); }); hecho = ''; guarda(); C.repinta(); }
    else if (a === 'dadoC') ponDado('cli', 0, dado(6) + dado(6));
    else if (a === 'dadoP') { A.e.forEach(s => { s.dp = dado(6) + dado(6); }); ponDado('dp', 0, A.e[0].dp); }
    else if (a === 'dadoT') ponDado(b.dataset.k, +b.dataset.e, b.dataset.k === 'dt' ? dado(6) : dado(6) + dado(6) + (gano(A, +b.dataset.e) > 0 ? dado(6) : 0));
    else if (a === 'clima') { quien = null; $('#ventana').innerHTML = `<div class="tit"><h3>Cambio de clima</h3><button class="sec" data-a="cierra">Cerrar</button></div><p>Ahora hay ${A.e[0].cli ? CLIMAS[cual2(A.e[0].cli)][0].toLowerCase() : 'clima sin tirar'}. Quienes sigan el directo verán el cambio.</p>${climaDado()}`; $('#ventana').showModal(); }
    else if (a === 'empieza') {
      if (!A.e[0].cli) { $('#dichoI').textContent = 'Falta la tirada de clima: está arriba, en el paso 2.'; return; }
      const si = quiere; A.e[0].ini = Date.now(); guarda(); C.repinta(); scrollTo(0, 0);
      if (si) conNube(async () => { await pon({ directo: true }); if (N.meta) N.meta.directo = true; C.repinta(); });
      else comparteYa();
    }
    else if (a === 'acaba') { if (!A.e[0].ini) A.e[0].ini = Date.now(); A.e[0].fin = Date.now(); guarda(); C.repinta(); scrollTo(0, 0); }
    else if (a === 'reabre') { A.e[0].fin = null; guarda(); C.repinta(); scrollTo(0, 0); }
    else if (a === 'cand') { const c = cand[+b.dataset.e], k = llave(b.dataset.n, b.dataset.nom); if (!c.delete(k)) { if (c.size > 2) c.delete([...c][0]); c.add(k); } C.repinta(); }
    else if (a === 'sortea') { const i = +b.dataset.e, l = [...cand[i]], k = l[dado(l.length) - 1], x = gente(i).find(y => llave(y.p.n, y.p.nom) === k); cand[i].clear(); if (x) { ficha(x.p.n, x.p.nom, 0, i).m = 1; guarda(); } C.repinta(); }
    else if (a === 'quitaM') { ficha(b.dataset.n, b.dataset.nom, 0, +b.dataset.e).m = 0; guarda(); C.repinta(); }
    else if (a === 'dadoS') { const p = ficha(b.dataset.n, b.dataset.nom, 0, +b.dataset.e), k = +b.dataset.k; for (let x = 0; x < k; x++) p.r[x] ||= 0; p.r[k] = dado(6) * 10 + dado(6); guarda(); C.repinta(); }
    else if (a === 'jugador') { quien = { n: b.dataset.n, nom: b.dataset.nom }; ventana(); }
    else if (a === 'mas') { const nom = $('#masNom').value.trim(), n = $('#masN').value.trim(); if (!nom) return $('#masNom').focus(); quien = { n: n || '*', nom, x: 1 }; ficha(quien.n, nom, 1).x = 1; guarda(); ventana(); }
    else if (p && ['mas1', 'menos', 'menosYa'].includes(a)) {
      const k = b.dataset.k; if (a === 'menosYa') quien.era[k] = Math.max(0, Math.min(quien.era[k], p[k]) - 1);
      p[k] = Math.max(0, Math.min(99, p[k] + (a === 'mas1' ? 1 : -1))); guarda(); ventana();
      ($(`#ventana [data-a=${a}][data-k=${k}]:enabled`) || $(`#ventana [data-a=mas1][data-k=${k}]`)).focus();
    }
    else if (p && a === 'quita') { p[b.dataset.k].splice(+b.dataset.i, 1); guarda(); ventana(); }
    else if (p && a === 'fuera') { A.e[lado].js = A.e[lado].js.filter(q => q !== p); $('#ventana').close(); }
    else if (a === 'cierra') $('#ventana').close();
    else if (a === 'enviar') envia(); 
    else if (a === 'ver') empaqueta(A).then(z => { location.hash = 'acta=' + z; });
    else if (a === 'borrar') { if (!seguro) { seguro = true; C.repinta(); } else { seguro = false; borra(); } }
  });
  document.addEventListener('change', e => {
    const h = e.target.dataset?.h; if (!h || !A || !quien) return;
    const p = ficha(quien.n, quien.nom);
    if (h === 'sec' || h === 'sub') p[h] = e.target.value.trim();
    else if (e.target.value) { p[h].push(+e.target.value); ventana(); }
    guarda();
  });
  // Antes de iniciar el partido, los dados no se guardan todavía.
  function ponDado(k, i, v) {
    A.e[i][k] = entre(v, 1, 18); if (fase(A)) guarda(); else calcula();
    if (k === 'cli' && $('#ventana').open) $('#ventana').close(); else C.repinta();
  }
  document.addEventListener('change', e => {
    const { t, e: i } = e.target.dataset || {}; if (!A) return;
    if (e.target.id === 'coPos') return pintaPuesto();
    if (e.target.id === 'coExtra') { $('#coHabL').hidden = !e.target.checked; return; }
    if (t === 'directo') quiere = e.target.checked; else if (t) ponDado(t, +i || 0, e.target.value);
    else if (e.target.matches('[data-cartas]')) { A.e[tienda.i].vcc = entre(e.target.value, 0, 999); if (fase(A)) guarda(); compra(); }
    else if (e.target.matches('[data-sube]')) { ficha(e.target.dataset.n, e.target.dataset.nom, 0, +i).sub = e.target.value.trim(); guarda(); $('#repaso').innerHTML = repaso(); }
  });
  document.addEventListener('toggle', e => { if (e.target.id === 'masDatos') masDatos = e.target.open; }, true);
  document.addEventListener('input', e => {
    const c = e.target.dataset?.c; if (!c || !A) return;
    const [i, k] = c.split('.'), x = e.target.value;
    // Lo escrito a mano manda sobre los dados.
    if (c === 'ent' || k === 'fama') A.e.forEach(q => { q.dp = null; }); else if (k === 'rec') A.e.forEach(q => { q.dt = null; }); else if (k === 'ff') A.e[i].df = null;
    if (c === 'ent') A.ent = entre(x, 0, 9999); else if (c === 'conc') { concede(+x); guarda(); return C.repinta(); }
    else A.e[i][k] = TXT.some(t => t[0] === k) ? x : entre(x, k === 'fama' ? -9 : 0, 99999);
    guarda(); $('#repaso').innerHTML = repaso();
    if (k === 'ti' || k === 'rec') $(`[data-c="${i}.tf"]`).placeholder = final(A.e[i]) ?? '';
  });
  $('#ventana').addEventListener('close', cierra);
  $('#ventana').addEventListener('click', e => { if (e.target.id === 'ventana') e.target.close(); });

  addEventListener('movil', e => { if (!V?.x) return; C.repinta(); if (!e.detail) $('#notaAvisos').textContent = 'El móvil no deja que la app muestre notificaciones. Puedes permitirlo en Ajustes, Aplicaciones, Semper Ludens, Notificaciones.'; });

  return {
    clave: (j, l, v) => id({ j, l, v }),
    // El último partido que se está rellenando en este dispositivo, para volver a él desde la portada.
    aMedias: () => borradores().filter(a => a.e[0].ini).sort((a, b) => b.e[0].ini - a.e[0].ini).filter(a => Date.now() - a.e[0].ini < 24 * 3600e3 && !guardadas.has(id(a)))[0],
    enviada(j, l, v) { const k = id({ j, l, v }), x = guardadas.get(k); return x && { ...x, ir: `#directo/${x.id}` }; },
    // Partidos que se están retransmitiendo, para la portada.
    vigila(ctx, fn) { C = Object.assign(C || {}, ctx); if (Nube.lista()) { let todos = []; let hoy = [], marca = ''; Nube.busca('estado', 'enviada').then(l => { apuntaG(l.map(deNube).filter(Boolean)); if (location.hash === '#partidos') C.repinta(); }).catch(() => {}); const cuenta = () => [vivos.length, hoy.length].join();
      const mira = () => {
        const t = todos.map(deNube).filter(Boolean).sort((x, y) => y.ms - x.ms); apuntaG(t); vivos = t.filter(enVivo); hoy = t.filter(deHoy); marca = cuenta();
        fn([...vivos, ...hoy.slice(0, 6)].map(x => ({ id: x.id, l: x.a.l, v: x.a.v, j: x.a.j, tl: td(x.a, 0), tv: td(x.a, 1), fin: finalizado(x), turno: enTurno(x.a.e[0].tur), clima: x.a.e[0].cli ? CLIMAS[cual2(x.a.e[0].cli)][0] : '', nuevas: !finalizado(x) && vistos()[x.id] ? porVer(x.id, buenas(x.jugadas)).length : 0 })));
        if (A && !N && vivos.some(y => id(y.a) === id(A)) && !$('#main .repaso a')) suave();
      };
      Nube.sigueRecientes(l => { todos = l; mira(); }); setInterval(() => { vivos = vivos.filter(enVivo); hoy = hoy.filter(deHoy); if (cuenta() !== marca) mira(); }, 60e3); } },
    fuera() { suelta(); if (V) { V.fin(); V = null; sigue(); } },
    pinta(resto, ctx, vista = 'acta') {
      C = Object.assign(C || {}, ctx); let m;
      if (vista !== 'directo' && V) { V.fin(); V = null; sigue(); }
      if (vista !== 'acta') { suelta(); return vista === 'directo' ? directo(resto) : unir(resto); }
      if (resto[0] === '=') {
        suelta(); A = null;
        if (C.cod !== resto) { C.cod = resto; C.recibida = undefined; abre(resto.slice(1)).catch(() => null).then(a => { if (C.cod === resto) { C.recibida = a; C.repinta(); } }); }
        if (C.recibida === undefined) return '<p class="aviso">Abriendo el acta…</p>';
        if (!C.recibida) return '<h2>No se ha podido abrir el acta</h2><p>El enlace está incompleto. Pide que te lo envíen otra vez.</p>';
        const k = id(C.recibida), mia = lee(k), igual = mia && JSON.stringify(mia) === JSON.stringify(C.recibida);
        return completa(C.recibida, `${pdfs()}<button class="sec" data-a="cronicaR">Escribir la crónica</button>${igual ? `<a class="sec bot" href="#acta/${k}">Volver a rellenarla</a>` : `<button class="sec" data-a="recibe">${mia ? 'Cambiar la que tengo aquí por esta' : 'Seguir rellenándola en este dispositivo'}</button>`}`);
      }
      if ((m = /^\/(\d+)-([a-z0-9]+)-([a-z0-9]+)$/.exec(resto)) && C.eq(m[2]) && C.eq(m[3]) && m[2] !== m[3]) {
        if (!A || id(A) !== resto.slice(1)) { suelta(); A = lee(resto.slice(1)) || nueva(+m[1], m[2], m[3]); lado = 0; tras = null; }
        conecta();
        return editar();
      }
      suelta(); A = null; return elegir();
    },
  };
})();
