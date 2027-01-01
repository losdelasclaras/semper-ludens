/* Salón de la Fama: el palmarés llega del Drive con los demás datos; los récords están copiados a mano de The Blood Bowl Times. */
const Fama = (() => {
  // Clasificaciones finales de la fase regular, ligas 9ª a 13ª (números 7, 14, 22, 29 y 36). Los periódicos las traen como imagen.
  // [jugador, puesto, equipo, entrenador, liga, cifra]. Están todos los que llegan a 8.
  const TD = [
    ['Leire', 'Blitzer amazona', 'Alegres Pelukeras Euskaldunas', 'Frutos', 12, 12], ['Spiny', 'Hombre lobo', 'Nigromancia de Moria', 'Rober', 11, 9],
    ['Spiny', 'Hombre lobo', 'Nigromancia de Moria', 'Rober', 12, 9], ['Adze', 'Vampiro corredor', 'Sylvanian Midnight Ramblers B.B.C.', 'Chus', 13, 9],
    ['Ortega Smith', 'Hobgoblin', 'Montevil Taurómacos', 'Frutos', 10, 8], ['Menina Zarreu', 'Corredora enana', 'Minas Tur B.C.', 'Yoni', 13, 8]];
  const BAJAS = [
    ['Caris', 'Guerrero del caos', 'Kaostiadores', 'Marcos', 9, 12], ['Un Señor de Córdoba', 'Defensa enano del caos', 'Montevil Taurómacos', 'Frutos', 10, 10],
    ['Brusca', 'Matatrolls', 'Minas Tur B.C.', 'Marilú', 11, 10], ['Krulu', 'Tumulario', 'Mariemburgo Rottens', 'Víctor', 13, 10],
    ['César Luis Minotti', 'Minotauro', "Sa'Caos Apa Taes", 'Tomás', 12, 9], ['Nagore', 'Bloqueadora amazona', 'Alegres Pelukeras Euskaldunas', 'Frutos', 12, 9],
    ['Duvani', 'Guerrero del caos', 'Kaostiadores', 'Marcos', 9, 8], ['Lord Kastragar', 'Guerrero de Khorne', 'Señores de la Sangre', 'Marcos', 11, 8],
    ['Hemptuh IV', 'Momia', 'Mariemburgo Rottens', 'Víctor', 12, 8], ['César Luis Minotti', 'Minotauro', "Sa'Caos Apa Taes", 'Tomás', 13, 8], ['Marius Plakatus', 'Ogro', 'Real Ogriedo', 'Corte', 13, 8]];
  // Trofeo Ayusín-Lombardi; en el periódico de la 9ª no sale.
  const AYUSIN = [['Stinson', 'Golem de carne', 'Bam Bam Necrosiders', 'Barri', 11, 16], ['Fenrir', 'Hombre lobo nórdico', "Chuster's Einherjar", 'Chúster', 12, 15],
    ['Barkero', 'Espectro', 'Nigromancia de Moria', 'Rober', 10, 13], ['Lord Sanguinus', 'Guerrero del caos', 'Caníbales de Vorshgar', 'Txarli', 13, 11]];
  const EQ_TD = [['Sospechosos Habituales', 'Buru', 12, 17], ['Alegres Pelukeras Euskaldunas', 'Frutos', 12, 17], ['Nigromancia de Moria', 'Rober', 12, 17]];
  const EQ_BAJAS = [['Minas Tur B.C.', 'Marilú', 11, 35], ['Kaostiadores', 'Marcos', 9, 33], ["Sa'Caos Apa Taes", 'Tomás', 12, 27]];
  // El Garrapato se lo lleva quien pierde la final. En estas dos ligas el palmarés nombra a quien la ganó, y no consta quién debió llevárselo.
  const GARRAPATO_DUDOSO = [15, 16];

  const titulos = p => {
    const t = {}, de = n => t[n] ||= { n, campeon: [], finalista: [], spyke: [], kroncha: [], garrapato: [] };
    for (const f of p) for (const k of ['campeon', 'finalista', 'spyke', 'kroncha', 'garrapato'])
      if (f[k] && !(k === 'garrapato' && GARRAPATO_DUDOSO.includes(f.ed))) de(f[k].entrenador)[k].push(f.ed);
    return Object.values(t).sort((a, b) => b.campeon.length - a.campeon.length || b.finalista.length - a.finalista.length || (b.spyke.length + b.kroncha.length) - (a.spyke.length + a.kroncha.length) || b.garrapato.length - a.garrapato.length || a.n.localeCompare(b.n, 'es'));
  };

  function pinta({ D, esc, drive }) {
    const p = [...(D.palmares || [])].filter(f => f.campeon).sort((a, b) => b.ed - a.ed), t = titulos(D.palmares || []);
    const quien = x => x ? `${esc(x.equipo)} <small>${esc(x.entrenador)}</small>` : 'No se disputó';
    const liga = f => `<li><span class="num">${+f.ed}ª</span><div><b>${esc(f.campeon.equipo)}</b><small>${esc(f.campeon.entrenador)}</small>
<dl><div><dt>Finalista</dt><dd>${quien(f.finalista)}</dd></div>${f.spyke ? `<div><dt>Spyke Cup</dt><dd>${quien(f.spyke)}</dd></div>` : ''}${f.kroncha ? `<div><dt>Kroncha Cup</dt><dd>${quien(f.kroncha)}</dd></div>` : ''}${f.garrapato ? `<div class="garra"><dt>Garrapato</dt><dd>${GARRAPATO_DUDOSO.includes(f.ed) ? 'Por aclarar' : quien(f.garrapato)}</dd></div>` : ''}</dl></div></li>`;
    const top = t.filter(x => x.campeon.length), veces = l => l.length ? `${l.length}` : '<span class="cero">0</span>';
    const doc = (D.documentos || []).find(a => /^palmar/i.test(a.nombre));
    const rk = (titulo, sub, filas) => `<section><h3>${titulo}</h3>${sub ? `<p class="nota">${sub}</p>` : ''}<ol>${filas.map(f => { const n = f.length, c = f[n - 1], j = n > 4; return `<li><div><span><b>${esc(f[0])}</b><small>${esc(j ? `${f[1]}, ${f[2]} (${f[3]})` : f[1])}. ${+f[n - 2]}ª liga</small></span><span class="num">${+c}</span></div><i style="width:${c / filas[0][filas[0].length - 1] * 100}%"></i></li>`; }).join('')}</ol></section>`;
    return `<div class="lema fama"><h2>Salón de la Fama</h2><p>${p.length ? `${p.length} ligas, ${top.length} entrenadores campeones.` : 'Los récords de la liga.'}</p></div>
${p.length ? `<h3>Campeones</h3><div class="reyes">${top.map(x => `<div><span class="num">${x.campeon.length}</span><b>${esc(x.n)}</b><small>${x.campeon.map(e => `${+e}ª`).join(', ')}</small></div>`).join('')}</div>
<h3 class="mas">Palmarés</h3><ol class="palm">${p.map(liga).join('')}</ol>
<p class="nota">La Copa Garrapato se la lleva quien pierde. En la 15ª y la 16ª falta aclarar a quién le tocó.${doc ? ` <a href="${drive(doc.id)}" target="_blank" rel="noopener">Ver el palmarés original</a>` : ''}</p>
<h3 class="mas">Vitrina de cada entrenador</h3><div class="desliza"><table class="vitrina"><thead><tr><th class="i">Entrenador</th><th>Ligas</th><th>Finales perdidas</th><th>Spyke</th><th>Kroncha</th><th>Garra&shy;patos</th></tr></thead><tbody>${t.map(x => `<tr><td class="i">${esc(x.n)}</td>${['campeon', 'finalista', 'spyke', 'kroncha', 'garrapato'].map(k => `<td>${veces(x[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="aviso">El palmarés todavía no ha llegado del Drive.</p>'}
<h2 class="mas">Récords</h2><p class="nota arriba">De la 9ª a la 13ª liga, que son las que cubrió The Blood Bowl Times. Cuentan los partidos de la fase regular de una sola liga, sin play-offs. La 10ª tuvo seis jornadas y las demás, siete.</p>
<div class="rk">${rk('Más touchdowns', 'Jugadores con 8 o más', TD)}${rk('Más bajas causadas', 'Jugadores con 8 o más', BAJAS)}${rk('Trofeo Ayusín-Lombardi', 'Para quien más bloqueos pifia. De la 10ª a la 13ª', AYUSIN)}${rk('Equipos con más touchdowns', '', EQ_TD)}${rk('Equipos con más bajas', '', EQ_BAJAS)}</div>`;
  }
  return { pinta, titulos };
})();
if (typeof module !== 'undefined') module.exports = Fama;
