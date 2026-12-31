/* Crónica del partido al estilo del Blood Bowl Times. Los hechos salen del acta; lo único inventado es la guasa. */
const Cronica = (() => {
  const RAZA = {
    'H. Lagarto': ['El césped quedó lleno de escamas y de una cola que nadie ha reclamado.', 'Los eslizones pidieron el descanso para tomar el sol. Se jugaba de noche.'],
    'En. del Caos': ['Se vieron sombreros tan altos que la última fila siguió el partido de oídas.', 'Los hobgoblins juran que ellos no estaban allí. El árbitro tampoco los había contado.'],
    Vampiros: ['El bar agotó el zumo de tomate y casi agota a los camareros.', 'Más de un siervo se fue a la ducha con el cuello bien tapado.'],
    'Nórdicos': ['La cerveza se acabó antes del saque inicial, y el partido siguió por pura costumbre.', 'Se oyó cantar en el vestuario. Los vecinos han puesto una denuncia.'],
    'Pacto del Caos': ['En ese vestuario se hablan seis idiomas y no se entienden en ninguno.', 'El traductor del equipo ha pedido el finiquito.'],
    'Nigrománticos': ['El olor llegó a la sala de prensa bastante antes que la alineación.', 'Alguien perdió un brazo. Apareció otro distinto, y lo dieron por bueno.'],
    Bretonianos: ['Hubo reverencias antes de cada placaje, que es la manera fina de pedir perdón por adelantado.', 'Un escudero sigue buscando la mitad de una armadura.'],
    Orcos: ['La charla táctica duró una palabra, y la palabra fue «WAAAGH».', 'La pizarra del vestuario apareció mordida.'],
    Nurgle: ['Las tres primeras filas fueron desalojadas por motivos sanitarios.', 'El balón ha sido incinerado, siguiendo el protocolo.'],
    'E. Oscuros': ['Las taquillas del visitante aparecieron abiertas. Las del local, también.', 'Se les vio sonreír, y eso nunca es buena señal.'],
    'E. Silvanos': ['Hubo quien se entretuvo en saludar a la grada con una pirueta de más.', 'Corrían tanto que el cronista tuvo que inventarse la mitad de los nombres. Es broma: todos salen del acta.'],
    Khorne: ['Alguien preguntó en el vestuario para qué servía el balón. Nadie supo contestarle.', 'El himno del equipo es un grito. La segunda estrofa, también.'],
    Goblins: ['El árbitro confiscó una motosierra, dos bombas y un pogo antes de empezar.', 'Un goblin salió volando y aún no ha dado señales de vida.'],
  };
  const ENTERO = { 'H. Lagarto': 'Hombres Lagarto', 'En. del Caos': 'Enanos del Caos', 'E. Oscuros': 'Elfos Oscuros', 'E. Silvanos': 'Elfos Silvanos' };
  const lista = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + (/^h?i(?!e)/i.test(l[l.length - 1]) ? ' e ' : ' y ') + l[l.length - 1];
  const N = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'], num = n => N[n] || String(n);

  // Siempre sale lo mismo para la misma acta y versión.
  function azar(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // a: acta; e: los dos equipos; td: tantos; jugadas: en orden, si se apuntaron en directo; version: para pedir otra redacción
  function escribe({ a, e, td, jugadas = [], version = 0 }) {
    const r = azar(`${a.j}-${a.l}-${a.v}-${version}`); for (let i = 0; i < 4; i++) r();
    const di = (...l) => l[Math.floor(r() * l.length)];
    const js = i => a.e[i].js, todos = k => [0, 1].flatMap(i => js(i).filter(p => Array.isArray(p[k]) ? p[k].length : p[k]).map(p => ({ ...p, i })));
    const [x, y] = td, g = x === y ? -1 : x > y ? 0 : 1, gana = g < 0 ? null : e[g].nombre, pierde = g < 0 ? null : e[1 - g].nombre, dif = Math.abs(x - y);
    const muertos = todos('hr').filter(p => p.hr.some(h => h > 14)), asesinos = todos('hc').filter(p => p.hc.some(h => h > 14));
    const p = [];

    let tit;
    if (a.conc) tit = di(`${gana} gana sin despeinarse: ${pierde} concede`, `${pierde} se queda en casa y ${gana} se lleva los puntos`);
    else if (muertos.length > 1) tit = `${muertos.length} entierros y ${x + y ? 'un partido' : 'ni un touchdown'}: ${e[0].nombre} ${x}, ${e[1].nombre} ${y}`;
    else if (g < 0) tit = x ? di(`Reparto de puntos y de golpes entre ${e[0].nombre} y ${e[1].nombre}`, `${e[0].nombre} y ${e[1].nombre} empatan a todo menos a moratones`) : di(`Cero touchdowns, muchos empujones: ${e[0].nombre} y ${e[1].nombre} firman las tablas`, `${e[0].nombre} y ${e[1].nombre} demuestran que el balón es opcional`);
    else if (dif > 1) tit = di(`Repaso de ${gana} a ${pierde}`, `${gana} pasa por encima de ${pierde} y luego da marcha atrás`, `Paseo de ${gana} con ${pierde} de alfombra`);
    else tit = di(`${gana} se lleva por los pelos el duelo con ${pierde}`, `Victoria de ${gana}, sufrimiento para todos`, `${gana} gana, ${pierde} pide la revancha y tiritas`);
    p.push(`🏈 *${tit.toUpperCase()}*`);
    p.push(`_Blood Bowl Times, ${a.j ? `jornada ${a.j}` : 'edición especial de play-off'}. ${di('De nuestro enviado especial, que lo vio desde debajo del asiento', 'Crónica escrita con una mano; la otra sujetaba la cerveza', 'De nuestro corresponsal en la enfermería', 'Crónica aprobada por el árbitro, previo pago')}._`);
    p.push(`*${e[0].nombre} ${x} - ${y} ${e[1].nombre}*`);

    if (a.conc) {
      p.push(di(`${pierde} concedió el partido. El público, que había venido a ver sangre, se conformó con el bocadillo.`, `Partido concedido por ${pierde}. Los de ${gana} lo celebraron igual, porque nadie les avisó de que no hacía falta.`));
    } else {
      p.push(`${a.ent ? `Ante ${(a.ent * 1000).toLocaleString('es-ES')} espectadores, ` : ''}${ENTERO[e[0].raza] || e[0].raza} contra ${ENTERO[e[1].raza] || e[1].raza}: ${di('lo que viene siendo una tarde tranquila', 'nada podía salir bien, y así fue', 'un partido para toda la familia, si la familia tiene estómago', 'había ganas de balón, y sobre todo de lo otro')}. ${di(...(RAZA[e[r() < .5 ? 0 : 1].raza] || ['El árbitro pitó el inicio y se apartó, que para algo tiene experiencia.']))}`);

      // Los tantos, uno a uno si consta el orden; si no, quién marcó.
      const orden = jugadas.filter(z => z.k === 't'), cuadra = orden.length && [0, 1].every(i => orden.filter(z => z.e === i).length === td[i]);
      if (cuadra) {
        const m = [0, 0], f = orden.map((z, n) => { const antes = m[z.e] - m[1 - z.e]; m[z.e]++; const eq = e[z.e].nombre, mar = `${m[0]}-${m[1]}`;
          return n === 0 ? di(`Abrió el marcador ${z.nom} para ${eq} (${mar})`, `El primero en pisar la línea fue de ${eq}: touchdown de ${z.nom} (${mar})`) : antes === -1 ? di(`${z.nom} puso las tablas para ${eq} (${mar})`, `empató ${eq} por medio de ${z.nom} (${mar})`) : antes === 0 ? di(`${z.nom} adelantó a ${eq} (${mar})`, `${eq} se puso por delante con otro de ${z.nom} (${mar})`.replace('otro de', 'el touchdown de')) : antes > 0 ? di(`${z.nom} amplió la ventaja de ${eq} (${mar})`, `${z.nom} hurgó en la herida (${mar})`) : `${z.nom} recortó para ${eq} (${mar})`; });
        p.push('🏉 ' + f.map((t, n) => n ? t[0].toUpperCase() + t.slice(1) : t).join('. ') + '.');
      } else if (x + y) {
        const f = [0, 1].map(i => { const l = js(i).filter(q => q.t).map(q => q.nom + (q.t > 1 ? ` (${q.t})` : '')); return l.length ? `por ${e[i].nombre}, ${lista(l)}` : ''; }).filter(Boolean);
        if (f.length) p.push(`🏉 ${di('Touchdowns', 'Pisaron la línea', 'Vieron la zona de anotación de cerca')}: ${f.join('; ')}.`);
      } else p.push(`🏉 ${di('De touchdowns no hay nada que contar. Del balón, tampoco: hubo ratos en que nadie sabía dónde estaba.', 'La zona de anotación acabó el partido como lo empezó: sin estrenar.')}`);

      const triple = todos('t').filter(q => q.t > 2)[0]; if (triple) p.push(`Mención aparte para ${triple.nom}, con ${num(triple.t)} touchdowns. ${di('Que alguien le pague lo que pide.', 'En el vestuario rival ya hay una colecta para contratarle un accidente.')}`);
      const pases = todos('p').sort((q, z) => z.p - q.p), ints = todos('i'), aire = [];
      if (pases.length) aire.push(pases[0].p > 1 ? `${pases[0].nom} completó ${num(pases[0].p)} pases` : pases.length > 3 ? `se completaron ${num(pases.length)} pases` : `hubo pase completado de ${lista(pases.map(q => q.nom))}`);
      if (ints.length) aire.push(`${lista(ints.map(q => q.nom))} ${ints.length > 1 ? 'pescaron' : 'pescó'} ${ints.reduce((n, q) => n + q.i, 0) > 1 ? 'balones ajenos' : 'un balón que no era para su equipo'}`);
      if (aire.length) p.push(`Por el aire, ${aire.join(', y ')}. ${di('Los puristas se quejaron: eso es jugar al balón.', 'Bonito, si a uno le gustan esas cosas.', '')}`.trim());

      // Heridas y muertos.
      const hc = [0, 1].map(i => js(i).reduce((n, q) => n + q.hc.length, 0)), hr = [0, 1].map(i => js(i).reduce((n, q) => n + q.hr.length, 0)), caen = [0, 1].map(i => Math.max(hc[1 - i], hr[i])), total = caen[0] + caen[1];
      if (total) {
        const brutos = todos('hc').sort((q, z) => z.hc.length - q.hc.length);
        let t = `🩸 Parte médico: ${total === 1 ? 'una herida' : `${total} heridas`} (${caen[0]} en ${e[0].nombre} y ${caen[1]} en ${e[1].nombre}).`;
        if (brutos.length && brutos[0].hc.length > 1) t += ` ${brutos[0].nom} mandó a ${num(brutos[0].hc.length)} a la enfermería${di(' y preguntó si había más', ' y aún le sobró partido', ', y sin cita previa')}.`;
        const peor = todos('hr').filter(q => q.hr.some(h => h > 10 && h < 15));
        if (peor.length) t += ` ${lista(peor.map(q => q.nom + (q.sec ? ` (${q.sec})` : '')))} se ${peor.length > 1 ? 'llevan' : 'lleva'} un recuerdo para siempre.`;
        p.push(t);
      } else p.push(`🩹 ${di('Ni una sola herida. La afición exige que le devuelvan el dinero.', 'El médico se aburrió tanto que acabó operando a un espectador sano.')}`);
      for (const q of muertos) {
        const c = asesinos.filter(z => z.i !== q.i), mato = c.length === 1 && muertos.filter(z => z.i === q.i).length === 1 ? c[0] : null;
        p.push(`⚰️ *D.E.P. ${q.nom}*, de ${e[q.i].nombre}. ${mato ? di(`Firma el certificado ${mato.nom}, con los nudillos.`, `Lo último que vio fue a ${mato.nom} llegando a la carrera.`) : di('Causa de la muerte: jugar al Blood Bowl.', 'El médico certificó que ya no se quejaba.')} ${di('No se admiten flores; sí donativos para el relevo.', 'Su taquilla ya tiene novio.', 'El Cementerio de la liga le ha hecho sitio.')}`);
      }
      // Muertes que solo apuntó quien las causó.
      for (const i of [0, 1]) if (!muertos.some(q => q.i === i)) for (const z of asesinos.filter(q => q.i !== i)) p.push(`⚰️ ${z.nom} dejó a ${e[i].nombre} con un jugador menos para siempre. ${di('Asegura que fue sin querer, y se le escapa la risa.', 'Preguntó si eso contaba doble.')}`);

      const cal = todos('k').map(q => ({ ...q, s: q.k.reduce((n, z) => n + z, 0) })).sort((q, z) => z.s - q.s)[0];
      if (cal && cal.s > 1) p.push(`💀 Candidatura al Trofeo Ayusín-Lombardi: ${cal.nom}, ${cal.s} puntos de calavera. ${di('Los dados han sido puestos a disposición judicial.', 'Nuffle estaba mirando, y se reía.')}`);
    }
    const mvp = todos('m'); if (mvp.length) p.push(`⭐ MVP: ${mvp.map(q => `${q.nom} (${e[q.i].nombre})`).join(' y ')}.`);
    p.push(di('_La próxima semana, más. Si queda alguien._', '_Nuffle da, Nuffle quita, y Nuffle saca un uno._', '_El árbitro no ha querido hacer declaraciones. Tampoco ha podido._'));
    return p.join('\n\n');
  }
  return { escribe };
})();
if (typeof module !== 'undefined') module.exports = Cronica;
