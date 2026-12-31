// Crónicas de actas inventadas: node firebase/pruebas/cronica.js [cuántas enseñar]
const C = require('../../web/js/cronica.js'), D = require('../../web/datos.json'), A = require('assert');
const J = (nom, o = {}) => ({ n: '1', nom, p: 0, i: 0, t: 0, m: 0, hc: [], hr: [], k: [], sec: '', sub: '', ...o });
const eq = i => D.equipos.find(e => e.id === i), acta = (l, v, a, b, o = {}) => ({ j: 5, l, v, ent: 24, conc: 0, e: [{ js: a }, { js: b }], ...o });
const casos = [
  [acta('miguel', 'yoni', [J('Parrondo', { t: 1, hc: [15, 3], m: 1 }), J('Güevu Duro', { t: 1 })], [J('Plasma', { t: 1 }), J('Plaqueta', { hr: [15] }), J('Rh', { hr: [3], p: 2, m: 1 })]), [2, 1], [{ k: 't', e: 1, nom: 'Plasma' }, { k: 't', e: 0, nom: 'Parrondo' }, { k: 't', e: 0, nom: 'Güevu Duro' }]],
  [acta('alfonso', 'corte', [J('Zurnok', { k: [3, 6] })], [J('Pogo')]), [0, 0], []],
  [acta('keko', 'pizo', [], [], { conc: 1 }), [0, 2], []],
  [acta('xose', 'victor', [J('Loboferatu', { t: 3, i: 1 })], [J('Burpees', { hc: [16], hr: [12], sec: '−1 MO' })], { j: 0, ent: null }), [3, 0], []],
];
const ver = +process.argv[2] || 0; let n = 0;
for (const [a, td, jugadas] of casos) for (let version = 0; version < 40; version++) {
  const e = [eq(a.l), eq(a.v)], t = C.escribe({ a, e, td, jugadas, version });
  A(!/undefined|null|NaN|\[object/.test(t), t); A(!/ {2}|\.\.|\( |,\s*\./.test(t), t); A(t.includes(`${e[0].nombre} ${td[0]} - ${td[1]} ${e[1].nombre}`), t);
  for (const s of a.e) for (const j of s.js) if (j.t || j.m || j.hr.some(h => h > 14)) A(t.includes(j.nom), t);
  A.equal(t, C.escribe({ a, e, td, jugadas, version })); if (version < ver) console.log(t + '\n\n----------\n'); n++;
}
console.log(`${n} crónicas: todo bien`);
