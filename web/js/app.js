{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const VISTAS = ['clasificacion', 'partidos', 'equipos', 'jugadores', 'cementerio', 'fama', 'documentos', 'acta', 'directo', 'unir'];
const COLORES = ['#c2242f', '#1c4fa8', '#e5a50a', '#6a2c91', '#0c7c7c', '#e2611c', '#30343a', '#7a4a21', '#8fa3ad', '#d14a8b', '#5b7f1e', '#3aa0d8', '#8c1d3f', '#c9b458', '#4b3fa0', '#d8dcd6'];
const enWeb = location.hostname.endsWith('.github.io'), enApk = /; wv\)/.test(navigator.userAgent);
// La app con avisos (la que tiene «Movil») también sabe imprimir. Si se publica otra APK, se sube APK_ULTIMA en config.js.
const sinImprimir = enApk && !self.Movil, apkVieja = enApk && (self.Movil?.version() || 0) < APK_ULTIMA;
let D = null, T = null, fallo = false, equipo = null, copa = 'spyke';
const eq = id => D.equipos.find(e => e.id === id);
const sig = n => (n > 0 ? '+' : '') + n;
const drive = id => `https://drive.google.com/file/d/${encodeURIComponent(id)}/view`;
const mil = n => (n * 1000).toLocaleString('es-ES');

const casco = (color, gira) => { const c = /^#[0-9a-f]{6}$/i.test(color) ? color : '#888888';
  return `<svg viewBox="0 0 120 104" aria-hidden="true"${gira ? ' style="transform:scaleX(-1)"' : ''}>
<path d="M24 34 8 6q24 2 34 18zM74 18 92 0q8 20-2 34z" fill="#efe6cf"/><path d="M8 6q24 2 34 18l-6 4Q26 14 8 6z" fill="#cbbd98"/>
<path d="M14 62C12 32 34 14 60 14s46 18 46 42l-34 4-4 18-8 20H36C22 92 15 80 14 62z" fill="${c}"/>
<path d="M14 62c1 18 8 30 22 36h24l4-10C38 90 22 82 14 62z" fill="#000" opacity=".25"/>
<path d="M54 14h13q12 18 11 45l-10 1q2-28-14-46z" fill="#fff" opacity=".9"/>
<circle cx="46" cy="64" r="7" fill="#000" opacity=".45"/>
<path d="M66 66h46M63 80h45M60 94h40M112 64q3 18-12 32M90 64q3 18-6 32" fill="none" stroke="#dfe4e6" stroke-width="6" stroke-linecap="round"/></svg>`; };
const color = e => COLORES[[...D.equipos].sort((a, b) => a.id < b.id ? -1 : 1).indexOf(e) % COLORES.length];
const logo = (e, gira) => /^img\/equipos\/[\w-]+\.jpg\?v=\w+$/.test(e.logo || '') ? `<img class="logo" src="${e.logo}" alt="" decoding="async">` : casco(color(e), gira);
// Foto que haya puesto el entrenador en el Drive; si no, el dibujo de su puesto con los colores del equipo; si no lo hay, el casco.
const dibujo = (j, e) => { const suya = /^img\/jugadores\/[\w-]+\.jpg\?v=\w+$/.test(j.foto || ''), p = (j.posicion || e.jugadores.find(x => x.nombre === j.nombre)?.posicion || '').replace(/^Independiente /, ''), d = `${e.id}-${PUESTOS[p]}`;
  return suya ? j.foto : FIGURAS.includes(d) ? `img/figuras/${d}.jpg` : `img/cascos/${BASES.includes(e.id) ? e.id : 'general'}.jpg`; };
const foto = (j, e) => `<span class="foto"><img ${Fotos.atr(e.id, j.nombre, dibujo(j, e))} alt="" loading="lazy" decoding="async"><span class="num">${/^\d+$/.test(j.num) ? esc(j.num) : j.num === '★' ? '★' : '✚'}</span></span>`;
const CAMARA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 7.5 6H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3.5L15 4zm3 4.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z" fill="currentColor"/></svg>';
const chip = (e, sub) => `<button class="eqn" data-eq="${esc(e.id)}">${logo(e)}<span><b>${esc(e.nombre)}</b><small>${esc(sub ?? `${e.entrenador}, ${e.raza}`)}</small></span></button>`;

// Subidas («+MO» entre las habilidades adquiridas) y bajadas (columna Lesiones de la hoja).
const cambio = (j, k) => (j.adquiridas.match(new RegExp('\\+' + k + '(?![A-ZÁÉÍÓÚ])', 'g')) || []).length + (parseInt(j.lesiones?.[k.toLowerCase()], 10) || 0);
const atributos = j => `<dl class="atr">${['MO', 'FU', 'AG', 'AR'].map(k => { const c = cambio(j, k); return `<div${c ? ` class="${c > 0 ? 'sube' : 'baja'}"` : ''}><dt>${k}</dt><dd class="num">${+j[k.toLowerCase()]}${c ? `<small>${c > 0 ? '▲ +' : '▼ −'}${Math.abs(c)}</small>` : ''}</dd></div>`; }).join('')}</dl>`;
const heridas = j => { const h = [...Object.entries(j.lesiones || {}).map(([k, v]) => `${v.replace('-', '−')} ${k.toUpperCase()}`), j.persistente && `Lesión persistente ${j.persistente}`].filter(Boolean); return h.length ? `<p class="herida"><b>Heridas permanentes:</b> ${esc(h.join(', '))}</p>` : ''; };

const caidos = id => (D.cementerio || []).filter(t => !id || t.equipo === id).sort((a, b) => b.n - a.n);
function tumba(t) {
  const e = eq(t.equipo), f = t.ficha, n = f?.num && /^\d+$/.test(f.num) ? f.num : t.num;
  const h = f ? [[f.td, 'TD', 'TD'], [f.her, 'baja', 'bajas'], [f.kills, 'muerto', 'muertos'], [f.comp, 'pase', 'pases'], [f.int, 'intercepción', 'intercepciones'], [f.mje, 'MVP', 'MVP']].filter(x => x[0] > 0).map(x => `${+x[0]} ${x[0] === 1 ? x[1] : x[2]}`) : [];
  return `<article class="tumba">${e && f && PUESTOS[f.posicion] ? `<img class="retrato" ${Fotos.atr(e.id, f.nombre, dibujo(f, e))} alt="">` : e ? logo(e) : ''}<b>${esc(t.nombre)}</b><small>${esc([n && `Nº ${n}`, f?.posicion, t.nombreEquipo].filter(Boolean).join(', '))}</small>
${f ? `<p class="num">${+f.pe}<small>PE</small></p><p>${esc(h.join(', ') || 'Se fue sin estrenarse')}</p>` : ''}<p>${t.jornada ? `Jornada ${+t.jornada}, ante` : 'Cayó ante'} ${esc(t.rival)} <span class="tanteo">(${+t.f} – ${+t.c})</span></p>${t.mato ? `<p class="mato">Lo mató ${esc(t.mato)}</p>` : ''}</article>`;
}
const jugadores = () => D.equipos.flatMap(e => e.jugadores.map(j => ({ ...j, e })));
const jornadas = () => [...new Set(D.partidos.map(m => m.jornada))];
const abierta = () => jornadas().find(j => D.partidos.some(m => m.jornada === j && !m.jugado));
let vivos = [], vigila = false;
const nuevas = x => `<b class="nuevas">${x.nuevas === 1 ? '1 jugada nueva' : `${+x.nuevas} jugadas nuevas`}</b>`;
function marcador() {
  const v = vivos.filter(x => !x.fin).length;
  if (vivos.length > 1) return `<div class="vivos">${v ? `<b class="vivo">En directo: ${v === 1 ? '1 partido' : `${v} partidos`}</b>` : '<b class="fin">Partidos finalizados</b>'}${vivos.map(x => `<a href="#directo/${esc(x.id)}">${logo(eq(x.l))}<span class="eq">${esc(eq(x.l).nombre)}</span><span class="num">${+x.tl} – ${+x.tv}</span><span class="eq">${esc(eq(x.v).nombre)}</span>${logo(eq(x.v), 1)}${x.nuevas ? `<small>${nuevas(x)}</small>` : x.fin && v ? '<small>Finalizado</small>' : !x.fin && (x.turno || x.clima) ? `<small>${esc([x.turno, x.clima].filter(Boolean).join('. '))}</small>` : ''}</a>`).join('')}<small>${v ? 'Pulsa el que quieras seguir' : 'Pulsa uno para ver el acta'}</small></div>`;
  if (vivos.length) { const x = vivos[0], lado = (e, g) => `<div>${logo(e, g)}<span class="eq">${esc(e.nombre)}</span></div>`;
    return `<a id="marcador" href="#directo/${esc(x.id)}">${lado(eq(x.l))}<div>${x.fin ? '<b class="fin">Finalizado</b>' : '<b class="vivo">En directo</b>'}<span class="num">${+x.tl} – ${+x.tv}</span><small>${x.nuevas ? nuevas(x) : x.fin ? 'Pulsa para ver el acta' : 'Pulsa para seguirlo'}</small>${x.fin ? '' : [x.turno, x.clima].filter(Boolean).map(t => `<small>${esc(t)}</small>`).join('')}</div>${lado(eq(x.v), 1)}</a>`; }
  const ult = D.partidos.filter(m => m.jugado), m = ult[ult.length - 1] || D.partidos[0];
  if (!m) return '';
  const L = eq(m.local), V = eq(m.visitante), lado = (e, g) => `<div>${logo(e, g)}<span class="eq">${esc(e.nombre)}</span></div>`;
  return `<a id="marcador" href="#partidos">${lado(L)}<div><small>${m.jugado ? 'Último resultado' : 'Próximo partido'}</small><span class="num">${m.jugado ? `${+m.tdL} – ${+m.tdV}` : 'VS'}</span><small>Jornada ${+m.jornada}</small></div>${lado(V, 1)}</a>`;
}
const volver = () => { const a = Acta.aMedias(); return a ? `<a class="volver" href="#acta/${esc(Acta.clave(a.j, a.l, a.v))}">Volver a tu acta<small>${esc(eq(a.l).nombre)} – ${esc(eq(a.v).nombre)}</small></a>` : ''; };
function inicio() {
  const divs = [...new Set(D.equipos.map(e => e.division))], j = abierta(), q = D.partidos.filter(m => m.jornada === j && !m.jugado).length;
  const top = jugadores().sort((a, b) => b.pe - a.pe)[0];
  const boton = (id, titulo, sub, extra = '') => `<a class="bt bt-${id}" href="#${id}">${extra}<span><b>${titulo}</b><small>${sub}</small></span></a>`;
  return `<section class="hero"><div class="club"><img src="img/logo-512.png" alt="" width="190" height="190"><div><h1>Club Semper Ludens</h1><p>${esc(`${D.edicion} Liga de Blood Bowl`.trim())}</p></div></div>${marcador()}${volver()}</section>
<nav class="botones" aria-label="Menú">
${boton('clasificacion', 'Clasificación', 'Divisiones, Spyke Cup y Kroncha Cup', `<span class="lideres" aria-hidden="true">${divs.map(d => logo(Liga.division(d, T, D.partidos)[0].e)).join('')}</span>`)}
${boton('partidos', 'Partidos', j === undefined ? 'Liguilla terminada' : `Jornada ${+j}, ${q === 1 ? 'falta 1' : `faltan ${q}`}`)}
${boton('acta', 'Crear acta', 'Apunta tu partido mientras juegas')}
${boton('equipos', 'Equipos', `${D.equipos.length} equipos y sus plantillas`)}
${boton('jugadores', 'Jugadores', top ? `Lidera ${esc(top.nombre)}, ${+top.pe} PE` : 'Los mejores de la liga')}
${boton('fama', 'Salón de la Fama', 'Campeones de siempre y récords')}
${boton('cementerio', 'Cementerio', D.cementerio?.length ? `${D.cementerio.length} caídos en el campo` : 'Los caídos de la liga')}
${boton('documentos', 'Documentos', 'Reglamento, palmarés y Blood Bowl Times')}</nav>${enWeb && !enApk ? '<p class="baja-apk"><a href="semper-ludens.apk" download>Descargar la app para Android</a></p>' : apkVieja ? '<p class="baja-apk"><a href="https://github.com/losdelasclaras/semper-ludens/raw/main/web/semper-ludens.apk">Actualizar la app: fotos de jugadores y actas en PDF</a></p>' : ''}`;
}
const fila = m => { const cl = x => !m.jugado ? '' : (x === 'local' ? m.tdL - m.tdV : m.tdV - m.tdL) > 0 ? ' class="gana"' : '';
  const dentro = `<span${cl('local')}>${logo(eq(m.local))}${esc(eq(m.local).nombre)}</span><span class="num">${m.jugado ? `${+m.tdL} – ${+m.tdV}` : 'VS'}${m.concedido ? '<small>Concedido</small>' : m.acta ? '<small>Ver acta</small>' : m.jugado ? '' : '<small>Crear acta</small>'}</span><span${cl('visitante')}>${logo(eq(m.visitante), 1)}${esc(eq(m.visitante).nombre)}</span>`;
  const env = !m.acta && Acta.enviada(m.jornada, m.local, m.visitante);
  if (env) return `<a class="par" href="${env.ir}"><span>${logo(eq(m.local))}${esc(eq(m.local).nombre)}</span><span class="num">${env.tl} – ${env.tv}<small>Ver acta</small></span><span>${logo(eq(m.visitante), 1)}${esc(eq(m.visitante).nombre)}</span></a>`;
  return m.acta ? `<a class="par" href="${drive(m.acta)}" target="_blank" rel="noopener">${dentro}</a>` : m.jugado ? `<div class="par">${dentro}</div>` : `<a class="par" href="#acta/${esc(Acta.clave(m.jornada, m.local, m.visitante))}">${dentro}</a>`; };

const ctx = () => ({ D, eq, esc, logo, foto, enApk: sinImprimir, repinta: pinta });
const PINTA = {
  acta: resto => Acta.pinta(resto, ctx()), directo: resto => Acta.pinta(resto, ctx(), 'directo'), unir: resto => Acta.pinta(resto, ctx(), 'unir'),
  clasificacion() {
    const divs = [...new Set(D.equipos.map(e => e.division))], k = D.kroncha;
    const tabla = d => `<section><h3>${esc(d)}</h3><table><thead><tr><th class="i"></th><th class="i">Equipo</th><th>PJ</th><th>V</th><th>E</th><th>D</th><th>Pts</th></tr></thead><tbody>${Liga.division(d, T, D.partidos).map((r, i, l) => `<tr${i === l.length - 1 ? ' class="corte"' : ''}><td class="i num">${i + 1}</td><td class="i">${chip(r.e)}</td><td>${r.pj}</td><td>${r.v}</td><td>${r.em}</td><td>${r.d}</td><td class="num">${r.pts}</td></tr>`).join('')}</tbody></table></section>`;
    const filas = copa === 'spyke' ? Liga.spyke(T).map(r => [r.e, `${r.tf} (${sig(r.tf - r.tc)})`, r.spyke]) : k.filas.map(f => [eq(f.id), `${f.bajas} (${sig(f.dif)})`, f.puntos]);
    return `<h2>Divisiones</h2><div class="divs">${divs.map(tabla).join('')}</div><p class="nota">Los tres primeros de cada división van a los play-offs de la SemperBowl y el cuarto juega la Copa Garrapato. Desempate: enfrentamiento directo y Spyke Cup.</p>
<h2 class="mas">Copas</h2><div class="fila" role="group" aria-label="Copa"><button class="${copa === 'spyke' ? 'pri' : 'sec'}" aria-pressed="${copa === 'spyke'}" data-copa="spyke">Spyke Cup</button><button class="${copa === 'kroncha' ? 'pri' : 'sec'}" aria-pressed="${copa === 'kroncha'}" data-copa="kroncha">Kroncha Cup</button></div>
<table><thead><tr><th class="i"></th><th class="i">Equipo</th><th>${copa === 'spyke' ? 'TD' : 'Bajas'}</th><th>Pts</th></tr></thead><tbody>${filas.map((f, i) => `<tr${i ? '' : ' class="lider"'}><td class="i num">${i + 1}</td><td class="i">${chip(f[0])}</td><td>${esc(f[1])}</td><td class="num">${+f[2]}</td></tr>`).join('')}</tbody></table>
<p class="nota">${copa === 'spyke' ? 'Calculada con todos los resultados del calendario.' : `Según la clasificación publicada en la jornada ${+k.jornada}.`}</p>`;
  },
  partidos() {
    const js = jornadas(), hoy = abierta();
    const sec = j => { const ps = D.partidos.filter(m => m.jornada === j), q = ps.filter(m => !m.jugado).length; return `<section class="jor"><h3>Jornada ${+j}${j === hoy ? `<small>${q === ps.length ? 'Próxima' : `En juego, ${q === 1 ? 'falta 1 partido' : `faltan ${q} partidos`}`}</small>` : ''}</h3>${ps.map(fila).join('')}</section>`; };
    return `<h2>Partidos</h2>${[...js.filter(j => j === hoy), ...js.filter(j => j > hoy), ...js.filter(j => hoy === undefined || j < hoy).reverse()].map(sec).join('')}`;
  },
  equipos() {
    const e = equipo && eq(equipo);
    if (!e) return `<h2>${D.equipos.length} equipos</h2><div class="eqs">${[...D.equipos].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map(x => chip(x)).join('')}</div>`;
    const r = T[e.id], ps = D.partidos.filter(m => m.local === e.id || m.visitante === e.id);
    const dato = (n, t) => `<div><span class="num">${n}</span><small>${t}</small></div>`;
    const jug = j => `<li><div class="jt"><button class="cambia" data-foto="${e.jugadores.indexOf(j)}" aria-label="Cambiar la foto de ${esc(j.nombre)}">${foto(j, e)}<i>${CAMARA}</i></button><span><b>${esc(j.nombre)}</b><small>${esc(j.posicion)}. ${mil(j.coste / 1000)}</small></span><span class="num pe">${+j.pe}<small>PE</small></span></div>
${atributos(j)}<p>${esc(j.iniciales)}${j.adquiridas ? `${j.iniciales ? ', ' : ''}<b>${esc(j.adquiridas)}</b>` : ''}</p>
${[[j.td, 'TD'], [j.her, 'bajas'], [j.comp, 'pases'], [j.int, 'intercepciones'], [j.mje, 'MVP']].some(x => x[0]) ? `<p class="hechos">${[[j.td, 'TD'], [j.her, 'bajas'], [j.comp, 'pases'], [j.int, 'intercepciones'], [j.mje, 'MVP']].filter(x => x[0]).map(x => `${+x[0]} ${x[0] === 1 ? ({ bajas: 'baja', pases: 'pase', intercepciones: 'intercepción' })[x[1]] || x[1] : x[1]}`).join(', ')}</p>` : ''}
${heridas(j)}${j.baja ? '<p class="lesion">Lesionado: se pierde el próximo partido</p>' : ''}</li>`;
    return `<button class="sec" data-eq="">Todos los equipos</button><div class="ficha">${logo(e)}<div><h2>${esc(e.nombre)}</h2><p>${esc(`${e.entrenador}, ${e.raza}. División ${e.division}`)}</p></div></div>
<div class="datos">${dato(`${r.v}-${r.em}-${r.d}`, 'V-E-D')}${dato(r.pts, 'Puntos')}${dato(mil(e.valoracion), 'Valoración')}${dato(mil(e.tesoreria), 'Tesorería')}${dato(+e.segundas, 'Segundas oport.')}${dato(+e.hinchas, 'Hinchas')}${dato(e.medico ? 'Sí' : 'No', 'Médico')}</div>
<h3>Plantilla</h3><ul class="plan">${e.jugadores.map(jug).join('')}</ul><p class="nota">Plantilla tras la jornada ${+e.hojaJornada}, con las estadísticas acumuladas de cada jugador. <a href="${drive(e.hoja)}" target="_blank" rel="noopener">Ver la hoja original</a></p>
<section class="jor mas"><h3>Sus partidos</h3>${ps.map(fila).join('')}</section>${caidos(e.id).length ? `<section class="mas"><h3>Sus caídos</h3><div class="tumbas">${caidos(e.id).map(tumba).join('')}</div></section>` : ''}`;
  },
  jugadores() {
    const js = jugadores();
    const rk = (t, k) => { const f = js.filter(j => j[k] > 0).sort((a, b) => b[k] - a[k] || b.pe - a.pe).slice(0, 10); return f.length ? `<section><h3>${t}</h3><ol>${f.map(j => `<li><div>${foto(j, j.e)}<span><b>${esc(j.nombre)}</b><small>${esc(j.posicion)}, ${esc(j.e.nombre)}</small></span><span class="num">${j[k]}</span></div><i style="width:${j[k] / f[0][k] * 100}%"></i></li>`).join('')}</ol></section>` : ''; };
    return `<h2>Mejores jugadores</h2><p class="nota arriba">Jugadores en activo, con lo acumulado en su hoja de equipo, temporadas anteriores incluidas.</p><div class="rk">${rk('Puntos de estrella', 'pe')}${rk('Touchdowns', 'td')}${rk('Bajas causadas', 'her')}${rk('Pases', 'comp')}${rk('Intercepciones', 'int')}${rk('MVP', 'mje')}</div>`;
  },
  cementerio() {
    const t = caidos(), hoy = t.filter(x => x.jornada).sort((a, b) => b.jornada - a.jornada), viejos = t.filter(x => !x.jornada);
    const grupos = [...new Set(viejos.map(x => x.nombreEquipo))].map(n => viejos.filter(x => x.nombreEquipo === n)).sort((a, b) => b.length - a.length);
    return `<div class="lema"><h2>Cementerio</h2><p>${t.length ? `Aquí descansan ${t.length} jugadores. Ninguno en paz.` : 'Todavía no hay nadie enterrado. Dadle tiempo.'}</p></div>
${hoy.length ? `<h3>Caídos esta temporada</h3><div class="tumbas">${hoy.map(tumba).join('')}</div>` : ''}
${grupos.length ? `<h3 class="mas">De temporadas anteriores</h3>${grupos.map(g => `<details><summary>${esc(g[0].nombreEquipo)}<small>${g.length === 1 ? '1 caído' : `${g.length} caídos`}</small></summary><div class="tumbas">${g.map(tumba).join('')}</div></details>`).join('')}` : ''}
<p class="nota">Salen de las notas de cada hoja de equipo. De quien muera a partir de ahora se guardarán también su puesto y sus números. De los anteriores, la hoja solo conserva el nombre y el partido.</p>`;
  },
  fama: () => Fama.pinta({ D, esc, drive }),
  documentos() {
    const g = {}; for (const a of D.documentos) { const r = a.ruta.split('/').filter(Boolean); (g[r[0] || 'La liga'] ||= {})[r.slice(1).join(' / ')] ||= []; g[r[0] || 'La liga'][r.slice(1).join(' / ')].push(a); }
    const li = l => `<ul class="docs">${l.map(a => `<li><a href="${drive(a.id)}" target="_blank" rel="noopener">${esc(a.nombre.replace(/\.(pdf|xlsm|xlsx|jpe?g)$/i, ''))}</a></li>`).join('')}</ul>`;
    return `<h2>Documentos</h2>${Object.entries(g).map(([n, s], i) => `<details${i < 1 ? ' open' : ''}><summary>${esc(n)}</summary>${Object.entries(s).map(([t, l]) => (t ? `<h4>${esc(t)}</h4>` : '') + li(l)).join('')}</details>`).join('')}<p class="nota">Se abren en la carpeta de Drive de la liga.</p>`;
  },
};

function pinta() {
  const h = location.hash.slice(1), s = h.split(/[/=]/)[0], v = VISTAS.includes(s) ? s : null;
  $('#cab').hidden = !v; document.body.classList.toggle('inicio', !v);
  if (!D) { $('#main').innerHTML = `<p class="aviso">${fallo ? 'No se han podido cargar los datos. Comprueba la conexión y vuelve a abrir la app.' : 'Cargando la liga…'}</p>`; return; }
  $('#titulo').textContent = `${D.edicion} Liga de Blood Bowl`.trim();
  if (!['acta', 'directo', 'unir'].includes(v)) Acta.fuera();
  if (!vigila) { vigila = true; Acta.vigila(ctx(), l => { vivos = l; if (!location.hash.slice(1)) pinta(); }); }
  const f = new Date(D.actualizado);
  $('#main').innerHTML = (v ? PINTA[v](h.slice(s.length)) : inicio()) + `<p class="pie">Datos del Drive de la liga. Último cambio recogido el ${f.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })} a las ${f.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}.${fallo ? ' Ahora no hay conexión y puede faltar lo más reciente.' : ''}</p>`;
}
async function carga() {
  try {
    const r = await fetch('datos.json', { cache: 'no-cache' }); if (!r.ok) throw Error(r.status);
    const d = await r.json(), igual = D?.huella === d.huella && !fallo;
    fallo = false; if (igual) return;
    D = d; T = Liga.cuentas(d.equipos, d.partidos);
  } catch (e) { console.warn('datos.json', e); fallo = true; }
  pinta();
}
document.addEventListener('click', e => {
  const f = e.target.closest('[data-foto]'); if (f) { const q = eq(equipo), j = q.jugadores[f.dataset.foto]; return Fotos.abre(q, j, dibujo(j, q), esc); }
  const b = e.target.closest('[data-eq],[data-copa]');
  if (b?.dataset.copa) { copa = b.dataset.copa; pinta(); $(`[data-copa=${copa}]`).focus(); }
  else if (b) { equipo = b.dataset.eq; if (location.hash === '#equipos') pinta(); else location.hash = 'equipos'; scrollTo(0, 0); }
  else { const a = e.target.closest('a[href^="#"]'); if (a) { equipo = null; scrollTo(0, 0); if (a.hash === location.hash) pinta(); } }
});
addEventListener('hashchange', () => { $('#ventana').open && $('#ventana').close(); pinta(); });
document.addEventListener('visibilitychange', () => document.hidden || carga());
setInterval(() => document.hidden || carga(), 10 * 60e3);
pinta(); carga(); Fotos.empieza();
if ('serviceWorker' in navigator && enWeb) navigator.serviceWorker.register('sw.js').catch(() => {});
}
