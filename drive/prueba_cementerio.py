"""Prueba del Cementerio con una liga inventada: python3 drive/prueba_cementerio.py"""
from leer_drive import cementerio

J = lambda n, nom, kills=0: {'num': n, 'nombre': nom, 'posicion': 'Línea', 'td': 2, 'kills': kills, 'baja': True}
E = lambda i, jor, *js: {'id': i, 'entrenador': i.title(), 'nombre': 'Equipo ' + i, 'hojaJornada': jor, 'jugadores': list(js)}
ps = [{'jornada': 5, 'local': 'ana', 'visitante': 'luis', 'jugado': True, 'tdL': 0, 'tdV': 1}]
fila = lambda *m: [{'n': 7, 'rival': 'Equipo luis', 'ent': 'Luis', 'f': 0, 'c': 1, 'muertos': list(m)}]
antes = {'cementerio': [], 'equipos': [E('ana', 4, J('3', 'Pepe II'), J('4', 'Bruno')), E('luis', 4, J('1', 'Hacha', 2), J('2', 'Otro'))]}

# Muere Pepe; a Bruno lo despiden (no sale en las notas). La hoja del rival todavía no ha llegado.
eq = [E('ana', 5, J('3', 'Nuevo')), E('luis', 4, J('1', 'Hacha', 2), J('2', 'Otro'))]
uno = cementerio(eq, ps, {'ana': fila('Pepe II'), 'luis': []}, antes, {})
assert [t['nombre'] for t in uno] == ['Pepe II'] and uno[0]['ficha']['num'] == '3' and uno[0]['jornada'] == 5
assert 'baja' not in uno[0]['ficha'] and 'mato' not in uno[0] and uno[0]['cuenta']['hacha'] == 2

# Llega la hoja del rival: Hacha tiene un muerto más.
eq2 = [eq[0], E('luis', 5, J('1', 'Hacha', 3), J('2', 'Otro'))]
dos = cementerio(eq2, ps, {'ana': fila('Pepe II'), 'luis': []}, {'cementerio': uno, 'equipos': eq}, {})
assert dos[0]['mato'] == 'Hacha' and 'cuenta' not in dos[0] and dos[0]['ficha']['td'] == 2

# Lecturas siguientes: se conserva. Y si el equipo ya no juega, sus muertos se quedan.
tres = cementerio(eq2, ps, {'ana': fila('Pepe II'), 'luis': []}, {'cementerio': dos, 'equipos': eq2}, {})
assert tres == dos
assert cementerio(eq2[1:], [], {'luis': []}, {'cementerio': tres, 'equipos': eq2}, {}) == dos

# La primera vez no hay lectura anterior de la que fiarse: nombre y partido, sin ficha.
assert 'ficha' not in cementerio(eq, ps, {'ana': fila('Pepe II'), 'luis': []}, {'equipos': antes['equipos']}, {})[0]
print('Cementerio: todo bien')
