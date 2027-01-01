# Semper Ludens

App del club, empezando por la liga de Blood Bowl.

- `drive/leer_drive.py` lee la carpeta de Drive de la liga y escribe `web/datos.json`.
- `web/` es la app. Se publica en GitHub Pages.
- `android/` es la APK, que abre esa web. La versión firmada está en `web/semper-ludens.apk`.
- `arte/` son las escenas 3D de la portada (Blender).

El acta de partido (`web/js/acta.js`) se guarda en el dispositivo. Con la conexión de Firebase puesta en `web/js/config.js`, además se comparte entre los dos entrenadores, se retransmite y llega a «Actas enviadas» (`web/js/nube.js`, reglas en `firebase/firestore.rules`). Sin ella, se envía dentro del propio enlace. `web/js/firebase.js` se genera con esbuild desde `firebase/entrada.js`.

Dos veces por hora se mira el Drive; si algo ha cambiado, se publica solo.
Fotos de jugadores: en el Drive, `Fotos/<entrenador>/<nombre del jugador>.jpg` (por ejemplo `Fotos/Miguel/Parrondo.jpg`). Sin foto, sale el dibujo de su puesto.

Los archivos del Drive tienen que conservar su nombre y su formato habituales (por ejemplo `Clasificación (Jornada 5).pdf`).
Si algo no cuadra, la app sigue con los últimos datos buenos y la tarea aparece en rojo en la pestaña Actions.

Cementerio: los caídos salen de las notas («Muere…») de la segunda página de cada hoja de equipo. Al desaparecer un jugador de la hoja, se guarda su última ficha en `datos.json`; quién lo mató se deduce de la cuenta de muertos del rival, y lo leído a mano en las fotos de las actas está en `drive/muertes.json`. Prueba: `python3 drive/prueba_cementerio.py`.
Crónica del partido: `web/js/cronica.js`, sin servicios externos; solo usa datos del acta. Prueba: `node firebase/pruebas/cronica.js 1`.
Dibujos de jugador: `arte/bustos.py` (Blender, figuras propias) y `arte/monta_figuras.py`; `web/js/figuras.js` dice qué figura toca a cada puesto y cuáles existen por equipo. Si falta una, sale el casco. La foto del Drive manda siempre.
Salón de la Fama: el palmarés se lee de `Palmarés….pdf` en cada lectura del Drive. Los récords de la 9ª a la 13ª liga están copiados a mano en `web/js/fama.js`, porque The Blood Bowl Times los trae como imagen.
