"""Lee la carpeta de Drive de la liga y escribe datos.json.

Uso: python3 leer_drive.py SALIDA.json [carpeta_con_pdfs_ya_bajados]
Necesita curl, poppler-utils (pdftotext, pdfimages) y Pillow. Si algo no cuadra, sale con error
y no toca el archivo anterior, para que la app nunca se quede a medias.
"""
import datetime, hashlib, html, json, os, re, subprocess, sys, tempfile, unicodedata
from concurrent.futures import ThreadPoolExecutor

from PIL import Image, ImageOps

CARPETA = '1HiTOVtVoizX5pDhOL4N3JgS_5x4lEo5c'


def curl(url, *mas):
    r = subprocess.run(['curl', '-fsSL', '-m', '60', '--retry', '2', *mas, url], capture_output=True)
    if r.returncode:
        raise RuntimeError('No se pudo leer Drive: ' + r.stderr.decode()[:200])
    return r.stdout.decode('utf8', 'replace')


def lista(cid):
    s = curl('https://drive.google.com/embeddedfolderview?id=' + cid)
    return [(html.unescape(t).strip(), html.unescape(u)) for u, t in
            re.findall(r'<a href="([^"]+)".*?flip-entry-title">(.*?)</div>', s, re.S)]


def arbol():
    out, nivel = [], [('', CARPETA)]
    with ThreadPoolExecutor(6) as ex:
        for _ in range(5):
            sig = []
            for (ruta, _i), hijos in zip(nivel, ex.map(lista, [n[1] for n in nivel])):
                for nombre, url in hijos:
                    c = re.search(r'/folders/([\w-]+)', url)
                    f = re.search(r'/d/([\w-]+)', url)
                    if c:
                        sig.append((ruta + nombre + '/', c[1]))
                    elif f:
                        out.append({'ruta': ruta, 'nombre': nombre, 'id': f[1]})
            nivel = sig
            if not nivel:
                break
    return out


def paginas(pdf):
    s = subprocess.run(['pdftotext', '-bbox', pdf, '-'], capture_output=True, check=True).stdout.decode()
    pat = r'<word xMin="([\d.-]+)" yMin="([\d.-]+)" xMax="([\d.-]+)" yMax="([\d.-]+)">(.*?)</word>'
    return [[{'x': (float(a) + float(c)) / 2, 'x0': float(a), 'x1': float(c), 'y': (float(b) + float(d)) / 2,
              't': html.unescape(t)} for a, b, c, d, t in re.findall(pat, p)] for p in s.split('<page ')[1:]]


def texto(ws):
    ws = sorted(ws, key=lambda w: w['y'])
    lineas = []
    for w in ws:
        if lineas and w['y'] - lineas[-1][0]['y'] < 3:
            lineas[-1].append(w)
        else:
            lineas.append([w])
    return ' '.join(w['t'] for l in lineas for w in sorted(l, key=lambda w: w['x'])).strip()


def clave(s):
    s = unicodedata.normalize('NFD', s.lower())
    return re.sub(r'[^a-z0-9]', '', ''.join(c for c in s if not unicodedata.combining(c)))


def entero(s):
    s = re.sub(r'[^\d-]', '', s or '')
    return int(s) if re.fullmatch(r'-?\d+', s) else 0


def calendario(pdf):
    ws, out = paginas(pdf)[0], []
    cab = [(w, n) for w in ws if w['t'] == 'JORNADA' for n in ws
           if n['t'].isdigit() and abs(n['y'] - w['y']) < 2 and 0 < n['x'] - w['x1'] < 15]
    fin = min([w['y'] for w in ws if w['t'] == 'Partido'] or [9e9])
    for w, n in cab:
        cx = (w['x0'] + n['x1']) / 2
        abajo = min([o['y'] for o, _ in cab if o['y'] > w['y'] + 5] + [fin])
        caja = [p for p in ws if cx - 92 < p['x'] < cx + 92 and w['y'] + 5 < p['y'] < abajo - 3]
        filas = {}
        for p in caja:
            k = next((k for k in filas if abs(k - p['y']) < 4), p['y'])
            filas.setdefault(k, []).append(p)
        for k in sorted(filas):
            f = filas[k]
            nom = [p for p in f if not re.fullmatch(r'[\d©]+', p['t'])]
            num = [p for p in f if re.search(r'\d', p['t']) and re.fullmatch(r'[\d©]+', p['t'])]
            a, b = texto([p for p in nom if p['x0'] < cx - 3]), texto([p for p in nom if p['x0'] >= cx - 3])
            if not a or not b:
                continue
            na, nb = [p for p in num if p['x'] < cx], [p for p in num if p['x'] >= cx]
            m = {'jornada': int(n['t']), 'local': a, 'visitante': b, 'jugado': bool(na and nb)}
            if m['jugado']:
                m['tdL'], m['tdV'] = entero(na[0]['t']), entero(nb[0]['t'])
            if any('©' in p['t'] for p in f):
                m['concedido'] = True
            out.append(m)
    return sorted(out, key=lambda m: m['jornada'])


def clasificacion(pdf):
    """Divisiones con sus equipos y la tabla de la Kroncha Cup, tal como están publicadas."""
    ws = paginas(pdf)[0]
    medio = (min(w['x0'] for w in ws) + max(w['x1'] for w in ws)) / 2
    divs, copas = [], {}
    for izq in (True, False):
        lado = [w for w in ws if (w['x'] < medio) == izq]
        tit = sorted([w for w in lado if w['t'] in ('DIVISIÓN', 'SPYKE', 'KRONCHA')], key=lambda w: w['y'])
        for i, t in enumerate(tit):
            hasta = tit[i + 1]['y'] if i + 1 < len(tit) else 9e9
            z = [w for w in lado if t['y'] + 3 < w['y'] < hasta - 5]
            cab = {w['t']: w for w in z if w['t'] in ('ENTRENADOR', 'EQUIPO', 'PUNTOS', 'TDs', 'Hits')}
            xe, xp = cab['EQUIPO']['x'], cab['PUNTOS']
            pos = sorted([w for w in z if re.fullmatch(r'\d+º', w['t'])], key=lambda w: w['y'])
            filas = []
            for p in pos:
                f = [w for w in z if abs(w['y'] - p['y']) < 5.6 and w['x'] > p['x1']]
                pts = [w for w in f if xp['x0'] - 3 < w['x'] < xp['x1'] + 3 and w['t'].isdigit()]
                nom = [w for w in f if w['x'] < xp['x0'] - 3 and w not in pts]
                # el entrenador termina en el paréntesis de la raza
                par = [w for w in nom if w['t'].endswith(')')]
                corte = par[0]['x1']
                ent = [w for w in nom if w['x'] <= corte]
                m = re.match(r'(.+?)\s*\((.+)\)$', texto_linea(ent))
                resto = sorted([w for w in f if w['x'] > xp['x1'] + 3], key=lambda w: w['x'])
                filas.append({'entrenador': m[1], 'raza': m[2], 'nombre': texto_linea([w for w in nom if w['x'] > corte]),
                              'puntos': int(pts[0]['t']), 'extra': [entero(w['t']) for w in resto]})
            if t['t'] == 'DIVISIÓN':
                n = next(w['t'] for w in lado if abs(w['y'] - t['y']) < 3 and w['x'] > t['x1'])
                divs.append((t['y'], {'nombre': n.capitalize(), 'filas': filas}))
            else:
                copas[t['t'].lower()] = filas
    return [d for _, d in sorted(divs, key=lambda d: d[0])], copas


def palmares(pdf):
    """Ganadores de cada liga: una fila por edición y una columna por título, con «Equipo (Entrenador)»."""
    ws = paginas(pdf)[0]
    y0 = next(w['y'] for w in ws if w['t'] == 'ED.')
    cab = [w for w in ws if abs(w['y'] - y0) < 4]
    semper = sorted(w['x'] for w in cab if w['t'] == 'SEMPERBOWL')
    cols = {'campeon': semper[0], 'finalista': semper[1],
            **{k: next(w['x'] for w in cab if w['t'] == t) for k, t in (('garrapato', 'GARRAPATO'), ('spyke', 'SPYKE'), ('kroncha', 'KRONCHA'))}}
    out = []
    for n in sorted([w for w in ws if re.fullmatch(r'\d+ª', w['t']) and w['y'] > y0], key=lambda w: w['y']):
        fila, celda = {'ed': int(n['t'][:-1])}, []
        for w in sorted([w for w in ws if abs(w['y'] - n['y']) < 5 and w['x0'] > n['x1']], key=lambda w: w['x']):
            if re.fullmatch('-+', w['t']):
                continue
            celda.append(w)
            if w['t'].endswith(')'):      # el entrenador, entre paréntesis, cierra cada casilla
                m = re.match(r'(.+?)\s*\(([^()]+)\)$', texto_linea(celda))
                x = (celda[0]['x0'] + w['x1']) / 2
                fila[min(cols, key=lambda k: abs(cols[k] - x))] = {'equipo': m[1].replace('´', "'"), 'entrenador': m[2]}
                celda = []
        if len(fila) > 1:
            out.append(fila)
    if not out or any('campeon' not in f for f in out[:-1]):
        raise RuntimeError('el palmarés no se entiende')
    return out


def texto_linea(ws):
    return ' '.join(w['t'] for w in sorted(ws, key=lambda w: w['x']))


def equipo(pdf):
    ws = paginas(pdf)[0]
    h = lambda t, n=0: sorted([w for w in ws if w['t'] == t], key=lambda w: (w['y'], w['x']))[n]
    y0, xpos = h('MJE')['y'], h('POSICIÓN')
    fin = h('DISPONIBLES:')['y']
    atr = {k: h(k, 0)['x'] for k in ('MO', 'FU', 'AG', 'AR')}
    les = {k: h(k, 1)['x'] for k in ('MO', 'FU', 'AG', 'AR')}
    cols = {'L': h('L')['x'], 'P': h('P')['x'], **{'l' + k: x for k, x in les.items()}, 'comp': h('COMP')['x'], 'td': h('TD')['x'],
            'int': h('INT')['x'], 'her': h('HER')['x'], 'kills': h('kills')['x'], 'mje': h('MJE')['x'], 'pe': h('PE')['x'], 'coste': h('COSTE')['x']}
    x_num = h('#')['x']
    adq = h('ADQUIRIDAS')
    c_adq = (h('HABILIDADES', 1)['x0'] + adq['x1']) / 2
    marca = sorted([w for w in ws if abs(w['x'] - x_num) < 7 and y0 + 4 < w['y'] < fin - 4 and w['x1'] - w['x0'] < 9], key=lambda w: w['y'])
    paso = (marca[-1]['y'] - marca[0]['y']) / (len(marca) - 1)
    js = []
    for i, m in enumerate(marca):
        f = [w for w in ws if abs(w['y'] - m['y']) <= paso / 2 and w is not m]
        ini_pos = (xpos['x'] - 35)
        nombre = [w for w in f if w['x0'] > m['x1'] and w['x0'] < 154 and w['x'] < 160]
        if not nombre:
            continue
        j = {'num': m['t'], 'nombre': re.sub(r'\s+([+-])(?=\s|$)', r'\1', texto(nombre)), 'posicion': texto([w for w in f if w not in nombre and w['x'] < atr['MO'] - 6 and w['x'] > ini_pos - 15])}
        if not m['t'].isdigit() and len(marca) == 16:
            j['dorsal'] = i + 1       # lesionado: la hoja tapa el número, pero cada fila es un dorsal
        for k, x in atr.items():
            j[k.lower()] = entero(texto([w for w in f if abs(w['x'] - x) < 5]))
        ini = [w for w in f if atr['AR'] + 5 < w['x'] < c_adq - 58]
        j['iniciales'] = re.sub(r'^0$', '', texto(ini))
        # Tras las habilidades adquiridas va el número de subidas; no forma parte del texto.
        j['adquiridas'] = texto([w for w in f if c_adq - 58 <= w['x'] < cols['L'] - 3 and not (w['t'].isdigit() and w['x'] > cols['L'] - 18)]).replace(' ,', ',')
        j['adquiridas'] = re.sub(r'^0$', '', j['adquiridas'])
        v = {k: '' for k in cols}
        for w in f:
            if w['x'] >= cols['L'] - 3:
                v[min(cols, key=lambda k: abs(cols[k] - w['x']))] += w['t']
        for k in ('comp', 'td', 'int', 'her', 'kills', 'mje', 'pe', 'coste'):
            j[k] = entero(v[k])
        if v['L']:
            j['baja'] = True          # columna L: se pierde el próximo partido
        if v['P']:
            j['persistente'] = v['P']  # columna P: lesión persistente
        l = {k[1:].lower(): v[k] for k in v if k[0] == 'l' and v[k]}
        if l:
            j['lesiones'] = l
        js.append(j)
    pie = [w for w in ws if w['y'] > fin]
    def dato(t, desde=None):
        a = next((w for w in pie if w['t'] == t), None)
        return texto([w for w in pie if a and abs(w['y'] - a['y']) < 4 and w['x'] > a['x1'] and (desde is None or w['x'] > desde) and w['x'] < 480]) if a else ''
    def cuenta(t):
        a = next((w for w in pie if w['t'] == t), None)
        n = [w for w in pie if a and abs(w['y'] - a['y']) < 4 and w['x'] > a['x1'] and w['t'].isdigit()]
        return int(min(n, key=lambda w: w['x'])['t']) if n else 0
    # Unas hojas escriben «1.420 000 gp» y otras «1.170.000 gp»: se guarda siempre en miles.
    miles = lambda n: n // 1000 if n >= 10000 else n
    return {'jugadores': js, 'valoracion': miles(entero(dato('VALORACION'))), 'tesoreria': miles(entero(dato('TESORERÍA'))),
            'segundas': cuenta('OPORTUNIDADES'), 'hinchas': cuenta('HINCHAS'), 'ayudantes': cuenta('AYUDANTES'),
            'animadoras': cuenta('ANIMADORAS'), 'medico': cuenta('MÉDICO')}


def logo(pdf, destino):
    """Guarda el logo del equipo (va en la hoja justo detrás del logo del club) y devuelve su huella."""
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['pdfimages', '-f', '1', '-l', '1', '-png', pdf, tmp + '/i'], check=True)
        ims = [Image.open(os.path.join(tmp, f)).convert('RGB') for f in sorted(os.listdir(tmp))]
    ims = [i for i in ims if i.height > 40][1:]      # fuera las tiras del título y el logo del club
    if not ims:
        return None
    # Excel parte a veces un logo grande en franjas del mismo ancho: se vuelven a unir.
    franjas = [i for i in ims if i.width == ims[0].width]
    im = Image.new('RGB', (ims[0].width, sum(i.height for i in franjas)))
    y = 0
    for i in franjas:
        im.paste(i, (0, y)); y += i.height
    im.thumbnail((480, 480))
    v = hashlib.sha256(im.tobytes()).hexdigest()[:10]
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    im.save(destino, quality=86, optimize=True)
    return v


def clave_jug(s):
    # «A+» y «A-» son dos jugadores distintos.
    s = s.strip()
    return clave(s) + {'+': 'mas', '-': 'menos'}.get(s[-1:], '')


def fotos(arch, equipos, base, antes, baja):
    """Fotos que suben los entrenadores: Fotos/<entrenador>/<nombre del jugador>.jpg.

    Se emparejan por nombre y no por dorsal, para que un fichaje no herede la foto del anterior.
    Una foto que falle nunca detiene la lectura: se conserva la que hubiera.
    """
    viejas = {(e['id'], clave_jug(j['nombre'])): j['foto'] for e in antes.get('equipos', []) for j in e['jugadores'] if j.get('foto')}
    suyas = {}
    for a in arch:
        r = a['ruta'].split('/')
        if clave(r[0]) == 'fotos' and len(r) > 2:
            suyas[(clave(r[1]), clave_jug(re.sub(r'\.\w{2,5}$', '', a['nombre'])))] = a
    hay = []
    for e in equipos:
        for j in e['jugadores']:
            k = clave_jug(j['nombre'])
            a = k and (suyas.get((e['id'], k)) or suyas.get((clave(e['nombre']), k)))
            if a:
                hay.append((e['id'], k, j, a))

    def una(x):
        eid, k, j, a = x
        try:
            with Image.open(baja(a)) as im:
                im = ImageOps.exif_transpose(im).convert('RGB')
            im = ImageOps.fit(im, (360, 360), centering=(.5, .35))
            v = hashlib.sha256(im.tobytes()).hexdigest()[:10]
            f = f'img/jugadores/{eid}-{k}.jpg'
            if viejas.get((eid, k)) != f'{f}?v={v}' or not os.path.exists(os.path.join(base, f)):
                os.makedirs(os.path.join(base, 'img/jugadores'), exist_ok=True)
                im.save(os.path.join(base, f), quality=84, optimize=True)
            j['foto'] = f'{f}?v={v}'
        except Exception as err:
            print('Foto que no se pudo leer:', a['ruta'] + a['nombre'], '-', err)
            if (eid, k) in viejas:
                j['foto'] = viejas[(eid, k)]
    with ThreadPoolExecutor(6) as ex:
        list(ex.map(una, hay))
    # Si alguien quita su foto del Drive, o el jugador ya no está, tampoco se queda aquí.
    usadas = {j['foto'].split('?')[0] for e in equipos for j in e['jugadores'] if j.get('foto')}
    d = os.path.join(base, 'img/jugadores')
    for f in os.listdir(d) if os.path.isdir(d) else ():
        if 'img/jugadores/' + f not in usadas:
            os.remove(os.path.join(d, f))


SIGUE = r'(?:Alquil|Compr|Ech[oa]|Despid|Ronda|Final|Semifinal|Cuartos|Campe|Ganador|Resucit|Partido|Mueren?\b|Premio|Trofeo)'


def historial(pdf):
    """Partidos de la segunda página de la hoja: número, rival, tanteo y los muertos que cita la nota."""
    s = subprocess.run(['pdftotext', '-f', '2', '-layout', pdf, '-'], capture_output=True, check=True).stdout.decode()
    out = []
    for l in s.splitlines():
        m = re.match(r'\s*(\d+)\s+(ganado|perdido|empatado)\s+(.+?)\s{2,}(\d+)\s*-\s*(\d+)\s(.*)', l)
        if not m:
            continue
        r = re.match(r'(.+?)\s*\(([^()]+)\)$', m[3].strip())
        nota = re.split(r'kgp', m[6], maxsplit=1)[-1].strip()
        muertos = []
        for x in re.finditer(r'\bMuere(n?)\s+(.+?)(?=\.\s*' + SIGUE + r'|\.?\s*$)', nota):
            for n in re.split(r',\s*|\s+y\s+', x[2]):
                n = re.sub(r'^(el|la|los)\s+', lambda a: a[1].capitalize() + ' ', re.sub(r'\s+', ' ', n).strip())
                n = re.sub(r'\s?-\s', '-', n)      # la hoja separa a veces el guion: «RH- II»
                if n:
                    muertos.append(n[:60])
        out.append({'n': int(m[1]), 'rival': (r[1] if r else m[3].strip()), 'ent': r[2] if r else '',
                    'f': int(m[4]), 'c': int(m[5]), 'muertos': muertos})
    return out


def cementerio(equipos, partidos, historias, antes, sabidas):
    """Los caídos de cada equipo, con la última ficha que tuvo quien ha muerto desde que la app mira el Drive.

    La hoja borra al jugador muerto: solo queda su nombre en las notas del partido. Por eso la ficha se
    copia de la lectura anterior y a partir de ahí se conserva. Un despedido no sale en las notas como muerto.
    """
    viejas = {(t['equipo'], t['nombreEquipo'], t['n'], clave_jug(t['nombre'])): t for t in antes.get('cementerio', [])}
    primera = 'cementerio' not in antes
    plantilla = {e['id']: e['jugadores'] for e in antes.get('equipos', [])}
    out, nuevos = [], []
    for e in equipos:
        filas = historias.get(e['id'], [])
        jugados = [m for m in partidos if m['jugado'] and e['id'] in (m['local'], m['visitante'])]
        for i, h in enumerate(filas):
            # De esta temporada, si es de las últimas filas y coinciden rival y tanteo con el calendario.
            este = {}
            if len(filas) - i <= len(jugados):
                for m in jugados:
                    casa = m['local'] == e['id']
                    riv = next(x for x in equipos if x['id'] == (m['visitante'] if casa else m['local']))
                    if clave(riv['entrenador']) == clave(h['ent']) and (m['tdL'], m['tdV']) == ((h['f'], h['c']) if casa else (h['c'], h['f'])):
                        este = {'jornada': m['jornada'], 'rivalId': riv['id']}
            for n in h['muertos']:
                k = clave_jug(n)
                t = {'equipo': e['id'], 'nombreEquipo': e['nombre'], 'n': h['n'], 'nombre': n, 'rival': h['rival'], 'ent': h['ent'], 'f': h['f'], 'c': h['c'], **este}
                v = viejas.pop((e['id'], e['nombre'], h['n'], k), None)
                if v:
                    t.update({x: v[x] for x in ('ficha', 'num', 'mato', 'cuenta') if x in v})
                elif not primera:
                    ps = plantilla.get(e['id'], [])
                    j = [p for p in ps if clave_jug(p['nombre']) == k] or [p for p in ps if len(k) > 3 and (k in clave(p['nombre']) or len(clave(p['nombre'])) > 3 and clave(p['nombre']) in k)]
                    if len(j) == 1:
                        t['ficha'] = {x: y for x, y in j[0].items() if x not in ('baja', 'foto')}
                    nuevos.append(t)
                t.update(sabidas.get(f"{e['id']}|{k}", {}) if este else {})
                out.append(t)
    # Quién lo mató: el rival al que le suben los muertos en su siguiente hoja, si no hay duda. Las hojas de los
    # dos equipos pueden llegar en lecturas distintas, así que se guarda cómo estaba la cuenta (`cuenta`).
    hojaAntes = {e['id']: e['hojaJornada'] for e in antes.get('equipos', [])}
    for t in nuevos:
        r = t.get('rivalId')
        if r and not t.get('mato') and hojaAntes.get(r, 99) < t['jornada']:
            t['cuenta'] = {clave_jug(p['nombre']): p['kills'] for p in plantilla.get(r, [])}
    for t in out:
        riv = next((e for e in equipos if e['id'] == t.get('rivalId')), None)
        if 'cuenta' not in t or not riv or riv['hojaJornada'] < t['jornada']:
            continue
        sube = {p['nombre']: p['kills'] - t['cuenta'].get(clave_jug(p['nombre']), 0) for p in riv['jugadores']}
        sube = {n: k for n, k in sube.items() if k > 0}
        muertes = sum((x['equipo'], x['n']) == (t['equipo'], t['n']) for x in out)
        if len(sube) == 1 and list(sube.values())[0] == muertes and riv['hojaJornada'] == t['jornada']:
            t['mato'] = next(iter(sube))
    for t in out:
        riv = next((e for e in equipos if e['id'] == t.get('rivalId')), None)
        if 'cuenta' in t and (not riv or riv['hojaJornada'] >= t['jornada']):
            del t['cuenta']
    # Equipos que ya no juegan, o que han empezado hoja nueva: sus muertos se quedan.
    actuales = {(e['id'], e['nombre']) for e in equipos}
    out += [t for (eq, nom, _n, _k), t in viejas.items() if (eq, nom) not in actuales]
    return out


def principal(salida, cache=None):
    base = os.path.dirname(os.path.abspath(salida))
    try:
        antes = json.load(open(salida, encoding='utf8'))
    except (OSError, ValueError):
        antes = {}
    arch = arbol()
    jor = lambda n: int((re.search(r'Jornada (\d+)', n) or [0, 0])[1])
    def uno(ruta, pref):
        c = [a for a in arch if a['ruta'] == ruta and clave(a['nombre']).startswith(clave(pref))]
        if not c:
            raise RuntimeError(f'No encuentro «{pref}» en la carpeta')
        return max(c, key=lambda a: jor(a['nombre']))
    fcal, fcla = uno('', 'Calendario'), uno('', 'Clasificación')
    feq = {}
    for a in arch:
        if a['ruta'] == 'Equipos Participantes/' and '. ' in a['nombre']:
            k = clave(a['nombre'].split('. ')[0])
            if k not in feq or jor(a['nombre']) > jor(feq[k]['nombre']):
                feq[k] = a
    with tempfile.TemporaryDirectory() as tmp:
        def baja(a):
            if cache:
                return os.path.join(cache, (a['ruta'] + a['nombre']).replace('/', '__'))
            f = os.path.join(tmp, a['id'] + '.pdf')
            curl('https://drive.google.com/uc?export=download&id=' + a['id'], '-o', f)
            if open(f, 'rb').read(5) != b'%PDF-':
                raise RuntimeError('Drive no ha devuelto el PDF ' + a['nombre'])
            return f
        with ThreadPoolExecutor(6) as ex:
            ks = list(feq)
            fs = list(ex.map(baja, [fcal, fcla] + [feq[k] for k in ks]))
        ps = calendario(fs[0])
        divs, copas = clasificacion(fs[1])
        hojas = {k: equipo(f) for k, f in zip(ks, fs[2:])}
        historias = {}
        for k, f in zip(ks, fs[2:]):
            try:
                historias[k] = historial(f)
            except Exception as err:      # las notas son un extra: nunca paran la lectura
                print('Notas que no se han podido leer:', k, '-', err)
        for k, f in zip(ks, fs[2:]):
            v = logo(f, os.path.join(base, 'img', 'equipos', k + '.jpg'))
            if v:
                hojas[k]['logo'] = f'img/equipos/{k}.jpg?v={v}'
        pie = ' '.join(w['t'] for w in paginas(fs[0])[0])
        try:
            titulos = palmares(baja(uno('', 'Palmarés')))
        except Exception as err:          # el palmarés es un extra: nunca para la lectura
            print('El palmarés se queda como estaba:', err)
            titulos = antes.get('palmares')

    equipos = []
    for d in divs:
        for f in d['filas']:
            k = clave(f['entrenador'])
            if k not in hojas:
                raise RuntimeError('Falta la hoja de equipo de ' + f['entrenador'])
            equipos.append({'id': k, 'entrenador': f['entrenador'] if "'" in f['entrenador'] else f['entrenador'].title(), 'nombre': f['nombre'],
                            'raza': f['raza'], 'division': d['nombre'], 'hoja': feq[k]['id'], 'hojaJornada': jor(feq[k]['nombre']), **hojas[k]})
    with tempfile.TemporaryDirectory() as tmp:
        def imagen(a):
            if cache:
                return os.path.join(cache, (a['ruta'] + a['nombre']).replace('/', '__'))
            f = os.path.join(tmp, a['id'])
            try:   # la miniatura de Drive pesa poco y convierte los formatos de iPhone
                curl(f"https://drive.google.com/thumbnail?id={a['id']}&sz=w800", '-o', f)
                Image.open(f).close()
            except Exception:
                curl('https://drive.google.com/uc?export=download&id=' + a['id'], '-o', f)
            return f
        fotos(arch, equipos, base, antes, imagen)
    ids = {e['id'] for e in equipos}
    # El calendario puede usar otro mote para un equipo: si solo sobra uno en cada lado, es el mismo.
    nombres = {clave(m[x]) for m in ps for x in ('local', 'visitante')}
    raros, libres = nombres - ids, ids - nombres
    if len(raros) != len(libres) or len(raros) > 1:
        raise RuntimeError(f'No cuadran los nombres del calendario: {raros} / {libres}')
    alias = {r: l for r, l in zip(raros, libres)}
    for m in ps:
        for x in ('local', 'visitante'):
            k = clave(m[x]); m[x] = alias.get(k, k)
    n = len(equipos)
    if n < 4 or any(len([m for m in ps if m['jornada'] == j]) != n // 2 for j in {m['jornada'] for m in ps}):
        raise RuntimeError('El calendario está incompleto')
    actas = [a for a in arch if a['ruta'].startswith('Actas')]
    primero = {}
    for a in actas:
        j = jor(a['ruta']); ab = [clave(x) for x in re.split(r'\s+vs\s+', re.sub(r'\.\w+$', '', a['nombre']))]
        primero[(j, frozenset(alias.get(x, 'tnt' if x == 'tomas' and 'tnt' in ids else x) for x in ab))] = a['id']
    for m in ps:
        i = primero.get((m['jornada'], frozenset((m['local'], m['visitante']))))
        if i:
            m['acta'] = i
    try:
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'muertes.json'), encoding='utf8') as f:
            sabidas = json.load(f)       # leído a mano de las fotos de las actas
        if any(k not in historias for k in ids):
            raise RuntimeError('faltan notas de algún equipo')
        caidos = cementerio(equipos, ps, historias, antes, sabidas)
    except Exception as err:
        print('El Cementerio se queda como estaba:', err)
        caidos = antes.get('cementerio')
    ed = re.search(r'(\d+ª) LIGA', pie)
    datos = {'edicion': ed[1] if ed else '', 'equipos': equipos, 'partidos': ps,
             'kroncha': {'jornada': jor(fcla['nombre']), 'filas': [{'id': clave(f['entrenador']), 'puntos': f['puntos'], 'bajas': f['extra'][0], 'dif': f['extra'][1]} for f in copas['kroncha']]},
             'oficial': {'jornada': jor(fcla['nombre']), 'puntos': {clave(f['entrenador']): f['puntos'] for d in divs for f in d['filas']},
                         'spyke': {clave(f['entrenador']): f['puntos'] for f in copas['spyke']}},
             **({} if caidos is None else {'cementerio': caidos}),
             **({'palmares': titulos} if titulos else {}),
             'documentos': [a for a in arch if not a['ruta'].startswith(('Actas', 'Equipos', 'Fotos'))]}
    huella = hashlib.sha256(json.dumps(datos, sort_keys=True).encode()).hexdigest()[:16]
    if antes.get('huella') == huella:
        print('Sin cambios'); return
    datos.update(huella=huella, actualizado=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='minutes'))
    with open(salida + '.tmp', 'w', encoding='utf8') as f:
        json.dump(datos, f, ensure_ascii=False, indent=1)
    os.replace(salida + '.tmp', salida)
    print('Actualizado:', len(equipos), 'equipos,', sum(m['jugado'] for m in ps), 'de', len(ps), 'partidos jugados')


if __name__ == '__main__':
    principal(*sys.argv[1:3])
