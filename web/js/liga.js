/* Reglas de la liga Semper Ludens (reglamento 2026): funciones puras. */
const Liga = {
  // PJ, V, E, D, TD y puntos de liguilla (3/1/0) de cada equipo.
  cuentas(equipos, partidos) {
    const t = {};
    for (const e of equipos) t[e.id] = { e, pj: 0, v: 0, em: 0, d: 0, tf: 0, tc: 0, pts: 0, spyke: 0 };
    for (const m of partidos) if (m.jugado) for (const [x, f, c] of [[t[m.local], m.tdL, m.tdV], [t[m.visitante], m.tdV, m.tdL]]) {
      const r = f > c ? 'v' : f === c ? 'em' : 'd';
      x.pj++; x[r]++; x.tf += f; x.tc += c;
      x.pts += { v: 3, em: 1, d: 0 }[r];
      // Spyke Cup: 5/3/1, un punto por TD y tres más si el rival no anota.
      x.spyke += { v: 5, em: 3, d: 1 }[r] + f + (c === 0 ? 3 : 0);
    }
    return t;
  },
  ratio: x => x.tc ? x.tf / x.tc : x.tf ? Infinity : 0,
  // Desempate: total de TD anotados y ratio de TD.
  spyke: t => Object.values(t).sort((a, b) => b.spyke - a.spyke || b.tf - a.tf || (Liga.ratio(b) > Liga.ratio(a) ? 1 : Liga.ratio(b) < Liga.ratio(a) ? -1 : 0)),
  // Desempate en la división: enfrentamiento directo y puesto en la Spyke Cup.
  division(nombre, t, partidos) {
    const orden = Liga.spyke(t).map(x => x.e.id), f = Object.values(t).filter(x => x.e.division === nombre);
    const directo = x => {
      const rivales = new Set(f.filter(y => y.pts === x.pts).map(y => y.e.id)); let n = 0;
      for (const m of partidos) if (m.jugado && rivales.has(m.local) && rivales.has(m.visitante)) {
        const mio = m.local === x.e.id ? m.tdL - m.tdV : m.visitante === x.e.id ? m.tdV - m.tdL : null;
        if (mio !== null) n += mio > 0 ? 3 : mio === 0 ? 1 : 0;
      }
      return n;
    };
    const dir = new Map(f.map(x => [x, directo(x)]));
    return f.sort((a, b) => b.pts - a.pts || dir.get(b) - dir.get(a) || orden.indexOf(a.e.id) - orden.indexOf(b.e.id));
  },
};
if (typeof module !== 'undefined') module.exports = Liga;
