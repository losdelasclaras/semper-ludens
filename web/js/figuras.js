/* Dibujos de jugador (arte/bustos.py): qué figura toca a cada puesto de la hoja y cuáles hay hechas en los colores de cada equipo. */
const BASES = ['alfonso', 'cebo', 'chuster', 'corte', 'jaime', 'jesus', 'keko', 'miguel', 'nico', 'pedro', 'pizo', 'rober', 'tnt', 'victor', 'xose', 'yoni'];
const PUESTOS = {
  'Saurio': 'saurio', 'Kroxigor': 'kroxigor', 'Eslizón': 'eslizon', 'Camaleón': 'camaleon', 'Centauro Toro': 'centauro', 'Defensa Enano del Caos': 'enano',
  'Hobgoblin': 'hobgoblin', 'Minotauro Adiestrado': 'minotauro', 'Minotauro': 'minotauro', 'Vampiro Blitzer': 'vblitzer', 'Vampiro Corredor': 'vcorredor', 'Vampiro Lanzador': 'vlanzador',
  'Siervo': 'siervo', 'Yehti': 'yeti', 'Hombre Lobo Nórdico': 'lobo', 'Valkyria': 'valkyria', 'Línea Nórdico': 'nordico', 'Ogro del Caos': 'ogro',
  'Rata Ogro': 'rataogro', 'Renegado Elfo Oscuro': 'elfocaos', 'Renegado Orco': 'blitzer', 'Renegado Skaven': 'skaven', 'Humano Renegado': 'renegado', 'Renegado Goblin': 'goblincaos',
  'Golem de Carne': 'golem', 'Hombre Lobo Nigromántico': 'lobogris', 'Espectro Nigromántico': 'espectro', 'Necrófago Nigromántico': 'necrofago', 'Zombi Nigromántico': 'zombi', 'Línea Bretoniano': 'bretlinea',
  'Escudero Bretoniano': 'escudero', 'Caballero Bretoniano': 'caballero', 'Troll': 'troll', 'Troll Entrenado': 'troll', 'Lanzador Orco': 'lanzador', 'Orco Grandote': 'grandote',
  'Blitzer Orco': 'blitzer', 'Orco': 'linea', 'Bestia de Nurgle': 'babosa', 'Guerrero de Nurgle': 'nurgle', 'Pestigor': 'pestigor', 'Putrefacto': 'putrefacto',
  'Blitzer Elfo Oscuro': 'dblitzer', 'Corredor Elfo Oscuro': 'dcorredor', 'Elfa Bruja': 'bruja', 'Asesino Elfo Oscuro': 'asesino', 'Línea Elfo Oscuro': 'dlinea', 'Elfo Oscuro': 'dlinea',
  'Línea Elfo Silvano': 'slinea', 'Lanzador Elfo Silvano': 'slanzador', 'Bailarín Guerrero': 'bailarin', 'Receptor Elfo Silvano': 'receptor', 'Bestia de Sangre': 'sanguinario', 'Guerrero de Khorne': 'khorne',
  'Khorngor': 'khorngor', 'Bárbaro de Khorne': 'barbaro', 'Fanático': 'fanatico', 'Goblin Volador': 'volador', 'Hooligan': 'hooligan', 'Chiflado': 'chiflado',
  'Pogo Saltarín': 'pogo', 'Bombardero': 'bombardero', 'Goblin': 'goblin',
};
const FIGURAS = [
  'alfonso-blitzer', 'alfonso-goblin', 'alfonso-grandote', 'alfonso-lanzador', 'alfonso-linea', 'alfonso-troll', 'cebo-lobo', 'cebo-nordico',
  'cebo-valkyria', 'cebo-yeti', 'chuster-asesino', 'chuster-bruja', 'chuster-dblitzer', 'chuster-dcorredor', 'chuster-dlinea', 'corte-bombardero',
  'corte-chiflado', 'corte-fanatico', 'corte-goblin', 'corte-hooligan', 'corte-pogo', 'corte-troll', 'corte-volador', 'jaime-babosa',
  'jaime-nurgle', 'jaime-pestigor', 'jaime-putrefacto', 'jesus-camaleon', 'jesus-eslizon', 'jesus-kroxigor', 'jesus-saurio', 'keko-centauro',
  'keko-enano', 'keko-hobgoblin', 'keko-minotauro', 'miguel-camaleon', 'miguel-eslizon', 'miguel-kroxigor', 'miguel-saurio', 'nico-centauro',
  'nico-enano', 'nico-hobgoblin', 'nico-minotauro', 'pedro-bretlinea', 'pedro-caballero', 'pedro-escudero', 'pizo-bailarin', 'pizo-receptor',
  'pizo-slanzador', 'pizo-slinea', 'rober-siervo', 'rober-vblitzer', 'rober-vcorredor', 'rober-vlanzador', 'tnt-blitzer', 'tnt-elfocaos',
  'tnt-goblincaos', 'tnt-minotauro', 'tnt-ogro', 'tnt-rataogro', 'tnt-renegado', 'tnt-skaven', 'victor-barbaro', 'victor-khorne',
  'victor-khorngor', 'victor-sanguinario', 'xose-espectro', 'xose-golem', 'xose-lobogris', 'xose-necrofago', 'xose-zombi', 'yoni-siervo',
  'yoni-vblitzer', 'yoni-vcorredor', 'yoni-vlanzador',
];
if (typeof module !== 'undefined') module.exports = { PUESTOS };
