# Semper Ludens

App del club, empezando por la liga de Blood Bowl.

- `drive/leer_drive.py` lee la carpeta de Drive de la liga y escribe `web/datos.json`.
- `web/` es la app. Se publica en GitHub Pages.
- `android/` es la APK, que abre esa web. La versión firmada está en `web/semper-ludens.apk`.
- `arte/` son las escenas 3D de la portada (Blender).

El acta de partido (`web/js/acta.js`) se guarda en el dispositivo y se envía dentro del propio enlace; no hay servidor.

Dos veces por hora se mira el Drive; si algo ha cambiado, se publica solo.
Fotos de jugadores: en el Drive, `Fotos/<entrenador>/<nombre del jugador>.jpg` (por ejemplo `Fotos/Miguel/Parrondo.jpg`). Sin foto, sale el casco de su equipo.

Los archivos del Drive tienen que conservar su nombre y su formato habituales (por ejemplo `Clasificación (Jornada 5).pdf`).
Si algo no cuadra, la app sigue con los últimos datos buenos y la tarea aparece en rojo en la pestaña Actions.
