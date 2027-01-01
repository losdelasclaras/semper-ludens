/* Actas compartidas y en directo, en Firestore. Sin NUBE en config.js, la app funciona igual pero sin esta parte. */
const Nube = (() => {
  let base = null, quien = null;
  const clave = p => `${p.n}|${p.nom}`;
  const ya = () => base ||= (async () => {
    const F = await import('./firebase.js'), app = F.initializeApp(NUBE), auth = F.getAuth(app);
    const db = F.initializeFirestore(app, {});
    return { F, auth, db };
  })().catch(e => { base = null; throw e; });
  const yo = () => quien ||= ya().then(async ({ F, auth }) => { await auth.authStateReady(); return (auth.currentUser || (await F.signInAnonymously(auth)).user).uid; }).then(u => { try { localStorage.setItem('nube-yo', 1); } catch { /* privado */ } return u; }).catch(e => { quien = null; throw e; });
  const azar = () => Array.from(crypto.getRandomValues(new Uint8Array(20)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b & 31]).join('');
  const lado = s => { const { js, ot, ...r } = s; return { ...r, ot: Object.fromEntries(ot.map(({ id, ...o }) => [id, o])), js: Object.fromEntries(js.map(p => [clave(p), p])) }; };
  const vuelve = d => ({ ...d, id: undefined, e: [d.e0, d.e1].map(s => ({ ...s, js: Object.values(s?.js || {}), ot: Object.entries(s?.ot || {}).map(([id, o]) => ({ ...o, id })) })) });
  const plazo = (p, ms = 12000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('sin conexión')), ms))]);

  // Qué ha cambiado entre dos versiones del acta: campos que escribir y jugadas que contar o retirar.
  function cambios(a, b) {
    const campos = [], nuevas = [], fuera = [];
    for (const k of ['ent', 'conc']) if (a[k] !== b[k]) campos.push([[k], b[k]]);
    for (const i of [0, 1]) {
      for (const k in b.e[i]) if (k !== 'js' && k !== 'ot' && a.e[i][k] !== b.e[i][k]) campos.push([[`e${i}`, k], b.e[i][k]]);
      for (const o of b.e[i].ot) if (!a.e[i].ot.some(x => x.id === o.id)) { const { id, ...x } = o; campos.push([[`e${i}`, 'ot', id], x]); }
      for (const o of a.e[i].ot) if (!b.e[i].ot.some(x => x.id === o.id)) campos.push([[`e${i}`, 'ot', o.id], undefined]);
      const A = new Map(a.e[i].js.map(p => [clave(p), p])), B = new Map(b.e[i].js.map(p => [clave(p), p]));
      for (const c of new Set([...A.keys(), ...B.keys()])) {
        const p = A.get(c), q = B.get(c); if (JSON.stringify(p) === JSON.stringify(q)) continue;
        campos.push([[`e${i}`, 'js', c], q]);
        const de = { e: i, n: (q || p).n, nom: (q || p).nom, ...(b.e[0].tur && { tu: b.e[0].tur }) };
        for (const k of ['t', 'p', 'i', 'm']) { const n = (q?.[k] || 0) - (p?.[k] || 0); for (let x = 0; x < Math.abs(n); x++) (n > 0 ? nuevas : fuera).push({ ...de, k, d: 0 }); }
        for (const k of ['hc', 'hr', 'k']) { const s = [...(q?.[k] || [])]; for (const x of p?.[k] || []) { const w = s.indexOf(x); if (w < 0) fuera.push({ ...de, k, d: x }); else s.splice(w, 1); } for (const x of s) nuevas.push({ ...de, k, d: x }); }
      }
    }
    return { campos, nuevas, fuera };
  }
  const fecha = l => l.map((x, i) => ({ ...x, ms: Date.now() + i }));

  const enCola = new Map();
  return {
    lista: () => !!NUBE, vuelve, cambios,
    async crea(a, vacia, directo) {
      const { F, db } = await plazo(ya()), uid = await plazo(yo());
      // Con mala conexión el envío queda en cola: al reintentar se espera a ese mismo, para no dejar dos actas iguales.
      const k = [a.j, a.l, a.v, a.e[0].ini].join(), va = enCola.get(k);
      if (va) { const r = await plazo(va); enCola.delete(k); return r; }
      const id = azar(), llave = azar(), ref = F.doc(db, 'actas', id), base = a;
      const p = F.setDoc(ref, { dueno: uid, creada: F.serverTimestamp(), cambiada: F.serverTimestamp(), j: a.j, l: a.l, v: a.v, ent: a.ent, conc: a.conc, e0: lado(a.e[0]), e1: lado(a.e[1]), estado: 'abierta', directo, jugadas: fecha(cambios(vacia, a).nuevas).slice(0, 380) })
        .then(() => F.setDoc(F.doc(ref, 'privado', 'llave'), { llave })).then(() => ({ id, llave, mia: 1, base }));
      enCola.set(k, p); p.catch(() => enCola.delete(k));
      const r = await plazo(p); enCola.delete(k); return r;
    },
    async une(id, llave) {
      const { F, db } = await plazo(ya()), uid = await plazo(yo()), ref = F.doc(db, 'actas', id);
      // Quien ya había entrado no puede volver a apuntarse, pero sigue teniendo permiso.
      await plazo(F.setDoc(F.doc(ref, 'editores', uid), { llave }).catch(e => { if (e.code !== 'permission-denied') throw e; }));
      return { id, llave };
    },
    // Avisa con cada cambio del acta; devuelve cómo dejar de escuchar.
    oye(id, fn, mal) {
      let fin = null, parado = false;
      ya().then(async ({ F, db }) => { if (localStorage.getItem('nube-yo')) await yo().catch(() => {}); if (!parado) fin = F.onSnapshot(F.doc(db, 'actas', id), { includeMetadataChanges: true }, s => { if (s.exists() || !s.metadata.fromCache) fn(s.exists() ? s.data({ serverTimestamps: 'estimate' }) : null, s.metadata.hasPendingWrites); }, mal); }).catch(mal);
      return () => { parado = true; fin?.(); };
    },
    async escribe(id, { campos, nuevas = [], fuera = [] }, jugadas = []) {
      const { F, db } = await ya(); await yo(); const ref = F.doc(db, 'actas', id), quita = [];
      for (const x of fuera) { const w = jugadas.findLast?.(y => !quita.includes(y) && y.e === x.e && y.k === x.k && y.d === x.d && y.n === x.n && y.nom === x.nom); if (w) quita.push(w); }
      const par = campos.flatMap(([c, v]) => [new F.FieldPath(...c), v === undefined ? F.deleteField() : v]);
      if (nuevas.length && jugadas.length + nuevas.length < 390) par.push('jugadas', F.arrayUnion(...fecha(nuevas)));
      const t = [F.updateDoc(ref, 'cambiada', F.serverTimestamp(), ...par)];
      if (quita.length) t.push(F.updateDoc(ref, 'cambiada', F.serverTimestamp(), 'jugadas', F.arrayRemove(...quita)));
      return Promise.all(t);
    },
    async borra(id) { const { F, db } = await ya(); await yo(); return F.deleteDoc(F.doc(db, 'actas', id)); },
    async busca(campo, valor) { const { F, db } = await ya(); return (await plazo(F.getDocs(F.query(F.collection(db, 'actas'), F.where(campo, '==', valor), F.limit(150))))).docs.map(d => ({ id: d.id, ...d.data() })); },
    // Fotos de jugadores: solo las que han cambiado desde la última que se tiene.
    sigueFotos(desde, fn, lista) { ya().then(({ F, db }) => F.onSnapshot(F.query(F.collection(db, 'fotos'), F.where('cambiada', '>', new Date(desde))), s => { lista(); s.docChanges().forEach(c => { const x = c.doc.data(); if (c.type !== 'removed' && x.cambiada) fn(c.doc.id, String(x.img), x.cambiada.toMillis() + 1); }); }, () => {})).catch(() => {}); },
    async ponFoto(id, img) { const { F, db } = await plazo(ya()); await plazo(yo()); return plazo(F.setDoc(F.doc(db, 'fotos', id), { img, cambiada: F.serverTimestamp() }), 25000); },
    // Lo que ha cambiado en el último día: partidos en directo y recién acabados.
    sigueRecientes(fn) { ya().then(({ F, db }) => F.onSnapshot(F.query(F.collection(db, 'actas'), F.where('cambiada', '>', new Date(Date.now() - 24 * 3600e3)), F.limit(150)), s => fn(s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }))), () => {})).catch(() => {}); },
  };
})();
