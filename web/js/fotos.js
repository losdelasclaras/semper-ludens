/* Foto de cada jugador, puesta por cualquiera desde la app. Se guarda en la base de datos y cada dispositivo solo descarga las nuevas. */
const Fotos = (() => {
  const BUENA = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/, MAX = 80000, LADO = 420;
  const clave = (equipo, nombre) => `${equipo}~${String(nombre).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'x'}`;
  const urls = new Map();
  let caja = null, v = null;
  // Copia en el dispositivo, para verlas sin conexión y no volver a bajarlas.
  const abre = () => caja ||= new Promise((si, no) => { const r = indexedDB.open('semper-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => si(r.result); r.onerror = () => no(r.error); });
  const pide = r => new Promise((si, no) => { r.onsuccess = () => si(r.result); r.onerror = () => no(r.error); });
  const guarda = (id, x) => abre().then(b => pide(b.transaction('f', 'readwrite').objectStore('f').put(x, id))).catch(() => {});
  function pon(id, img) {
    const antes = urls.get(id); urls.delete(id);
    if (BUENA.test(img)) { const t = atob(img.slice(23)), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); urls.set(id, URL.createObjectURL(new Blob([b], { type: 'image/jpeg' }))); }
    for (const q of document.querySelectorAll(`img[data-f="${id}"]`)) q.src = urls.get(id) || q.dataset.o;
    if (antes) setTimeout(() => URL.revokeObjectURL(antes), 5000);
  }
  async function empieza() {
    let desde = 0;
    try { const s = (await abre()).transaction('f').objectStore('f'), [ks, xs] = await Promise.all([pide(s.getAllKeys()), pide(s.getAll())]); ks.forEach((k, i) => { desde = Math.max(desde, xs[i].ms); if (!urls.has(k)) pon(k, xs[i].img); }); } catch { /* sin almacén: se bajan todas */ }
    // Sin permiso en la base de datos para las fotos, el botón no sale.
    if (Nube.lista()) Nube.sigueFotos(desde, (id, img, ms) => { if (!/^[a-z0-9]+~[a-z0-9-]+$/.test(id)) return; pon(id, img); guarda(id, { img, ms }); }, () => document.body.classList.add('con-fotos'));
  }
  const atr = (equipo, nombre, otra) => { const id = clave(equipo, nombre); return `src="${urls.get(id) || otra}" data-f="${id}" data-o="${otra}"`; };

  // Ventana para elegirla, encuadrarla y guardarla.
  const d = document.createElement('dialog'); d.id = 'ponfoto'; d.setAttribute('aria-label', 'Foto del jugador'); document.body.append(d);
  const q = s => d.querySelector(s), di = t => { q('#fDi').textContent = t; };
  function pinta() {
    const { eq, j, esc, otra } = v, id = clave(eq.id, j.nombre), tiene = urls.has(id), movil = matchMedia('(pointer:coarse)').matches && !/; wv\)/.test(navigator.userAgent);
    const sube = (t, c, extra = '') => `<label class="${c} sube-f">${t}<input type="file" accept="image/*"${extra}></label>`;
    d.innerHTML = `<div class="tit"><h3>${esc(j.nombre)}</h3><button class="sec" data-fa="fin">Cerrar</button></div>${v.img ? `<canvas width="${LADO}" height="${LADO}" aria-label="Arrastra para encuadrar"></canvas><label class="zoom">Acercar<input type="range" min="1" max="4" step="0.01" value="${v.z}"></label><p class="nota">Arrastra la foto para encuadrarla.</p><p class="fila"><button class="pri" data-fa="guarda">Guardar la foto</button>${sube('Elegir otra', 'sec')}</p>` : `<img ${atr(eq.id, j.nombre, otra)} alt=""><p class="fila">${sube(tiene ? 'Cambiar la foto' : 'Elegir una foto', 'pri')}${movil ? sube('Hacer una foto', 'sec', ' capture="environment"') : ''}${tiene ? '<button class="sec" data-fa="quita">Volver al dibujo</button>' : ''}</p><p class="nota">La verá todo el mundo.</p>`}<p class="aviso" id="fDi" role="status"></p>`;
    if (v.img) dibuja();
  }
  const medida = () => LADO / Math.min(v.img.width, v.img.height) * v.z;
  function encaja() { const m = medida(), w = v.img.width * m, h = v.img.height * m; v.x = Math.min(0, Math.max(LADO - w, v.x)); v.y = Math.min(0, Math.max(LADO - h, v.y)); }
  function dibuja() { encaja(); const m = medida(), c = q('canvas').getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, LADO, LADO); c.drawImage(v.img, v.x, v.y, v.img.width * m, v.img.height * m); }
  function acerca(z) { const a = medida(), c = LADO / 2; v.z = z; const k = medida() / a; v.x = c - (c - v.x) * k; v.y = c - (c - v.y) * k; dibuja(); }
  d.addEventListener('change', async e => {
    const f = e.target.type === 'file' && e.target.files[0]; if (!f) return;
    try { const g = await createImageBitmap(f); v.img = g; v.z = 1; const m = medida(); v.x = (LADO - g.width * m) / 2; v.y = (LADO - g.height * m) / 2; pinta(); }
    catch { di('Esa imagen no se puede abrir. Prueba con otra, en JPG o PNG.'); }
  });
  d.addEventListener('input', e => { if (e.target.type === 'range') acerca(+e.target.value); });
  let coge = null;
  d.addEventListener('pointerdown', e => { if (e.target.tagName === 'CANVAS') { coge = [e.clientX, e.clientY]; e.target.setPointerCapture(e.pointerId); } });
  d.addEventListener('pointermove', e => { if (!coge) return; const k = LADO / q('canvas').clientWidth; v.x += (e.clientX - coge[0]) * k; v.y += (e.clientY - coge[1]) * k; coge = [e.clientX, e.clientY]; dibuja(); });
  for (const t of ['pointerup', 'pointercancel']) d.addEventListener(t, () => { coge = null; });
  async function manda(img) {
    const id = clave(v.eq.id, v.j.nombre), suya = v; di('Guardando…');
    try { await Nube.ponFoto(id, img); pon(id, img); if (v === suya) d.close(); }
    catch (e) { console.warn('foto', e); if (v === suya) di(e.code === 'permission-denied' ? 'Las fotos todavía no están activadas en la base de datos del club.' : 'No se ha podido guardar. Comprueba la conexión y vuelve a intentarlo.'); }
  }
  d.addEventListener('click', e => {
    if (e.target === d) return d.close();
    const a = e.target.closest('[data-fa]')?.dataset.fa;
    if (a === 'fin') d.close();
    else if (a === 'quita') manda('');
    else if (a === 'guarda') { let c = .86, s; do { s = q('canvas').toDataURL('image/jpeg', c); c -= .1; } while (s.length > MAX && c > .2); manda(s); }
    else if (e.target.closest('.sube-f') && /; wv\)/.test(navigator.userAgent) && (self.Movil?.version() || 0) < 5) { e.preventDefault(); di('Para subir fotos hay que actualizar la app: el enlace está abajo del todo en la portada.'); }
  });
  d.addEventListener('close', () => { v = null; });
  addEventListener('hashchange', () => d.open && d.close());
  return { atr, empieza, abre(eq, j, otra, esc) { v = { eq, j, otra, esc, img: null, z: 1, x: 0, y: 0 }; pinta(); d.showModal(); } };
})();
