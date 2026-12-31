// Crónicas de actas inventadas con jugadores de verdad: node firebase/pruebas/cronica.js [cuántas enseñar]
global.PUESTOS = require('../../web/js/figuras.js').PUESTOS;
const C = require('../../web/js/cronica.js'), D = require('../../web/datos.json'), A = require('assert');
let s = 5; const r = n => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 2147483648 * n); };
const eq = i => D.equipos.find(e => e.id === i), ver = +process.argv[2] || 0, textos = [];
D.partidos.forEach((m, turno) => {
  const e = [eq(m.local), eq(m.visitante)], js = e.map(q => q.jugadores.filter(j => /^\d+$/.test(j.num)).map(j => ({ n: j.num, nom: j.nombre, p: 0, i: 0, t: 0, m: 0, hc: [], hr: [], k: [], sec: '', sub: '' })));
  const jugadas = [], td = [r(4), r(3)], conc = r(20) === 0 ? 1 : 0, al = l => l[r(l.length)];
  if (conc) { td[0] = 0; td[1] = 2; } else {
    [0, 1].forEach(i => { for (let n = 0; n < td[i]; n++) { const j = al(js[i]); j.t++; jugadas.push({ k: 't', e: i, n: j.n, nom: j.nom, o: r(1000) }); } for (let n = r(4); n--;) { const d = 1 + r(16); al(js[i]).hc.push(d); al(js[1 - i]).hr.push(d); } if (r(2)) al(js[i]).p += 1 + r(3); if (!r(4)) al(js[i]).i++; if (!r(3)) al(js[i]).k.push(3, 6); al(js[i]).m = 1; });
    jugadas.sort((x, y) => x.o - y.o);
  }
  const a = { j: m.jornada, l: m.local, v: m.visitante, ent: 24, conc, e: js.map(l => ({ js: l.filter(p => p.t || p.p || p.i || p.m || p.hc.length || p.hr.length || p.k.length) })) }, previos = [['v', 'v'], ['d', 'd', 'e']];
  for (let version = 0; version < 6; version++) for (const jug of [jugadas, []]) {
    const t = C.escribe({ a, e, td, jugadas: jug, version, turno, previos });
    A(!/undefined|null|NaN|\[object|[{}]/.test(t), t); A(!/ {2}|\.\.|\( | [,.;:]|(?<!\p{L})(de|a) el (?=\p{Ll})/u.test(t), t); A(t.includes(`${e[0].nombre} ${td[0]} - ${td[1]} ${e[1].nombre}`), t);
    if (!conc) for (const l of a.e) for (const j of l.js) if (j.t || j.m || j.hr.some(h => h > 14)) A(t.includes(j.nom), j.nom + '\n' + t);
    if (jug.length && !conc) A(t.includes(`${td[0]}-${td[1]}`), t);
    A.equal(t, C.escribe({ a, e, td, jugadas: jug, version, turno, previos }));
    if (!version && jug === jugadas) { textos.push(t); if (turno % 8 < 1 && ver > turno / 8) console.log(t + '\n\n----------\n'); }
  }
});
// Dentro de una jornada, cuántas frases largas comparten dos crónicas (sin contar nombres).
const fr = t => new Set(t.replace(/\*.*?\*/g, '').split(/(?<=[.:;])\s+/).filter(x => x.length > 45)), rep = [];
for (let i = 0; i < textos.length; i++) for (let k = i + 1; k < textos.length && k < i + 8; k++) { const b = fr(textos[k]); rep.push([...fr(textos[i])].filter(x => b.has(x)).length); }
console.log(`${textos.length * 12} crónicas: todo bien. Frases iguales entre dos partidos cercanos: media ${(rep.reduce((x, y) => x + y, 0) / rep.length).toFixed(2)}, máximo ${Math.max(...rep)}. Palabras: ${Math.round(textos.reduce((n, t) => n + t.split(/\s+/).length, 0) / textos.length)}`);
