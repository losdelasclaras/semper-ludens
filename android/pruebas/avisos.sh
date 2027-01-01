#!/bin/bash
# Prueba de principio a fin en un emulador: seguir un partido, bloquear el móvil y recibir las jugadas.
mkdir -p salida; exec > >(tee salida/registro.txt) 2>&1
fallo=0; ok() { echo "OK: $1"; }; mal() { echo "MAL: $1"; fallo=1; }
D=http://127.0.0.1:8085/v1/projects/demo-s/databases/\(default\)/documents/actas ID=abcdefghij0123456789
curl -sfLo fs.jar https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v1.20.2.jar
java -jar fs.jar --host 0.0.0.0 --port 8085 --project_id demo-s > salida/base.txt 2>&1 &
cp -r web /tmp/web
sed -i "s/projectId: '[^']*'/projectId: 'demo-s'/" /tmp/web/js/config.js
(mkdir -p /tmp/n && cd /tmp/n && npm init -y > /dev/null && npm i --silent firebase esbuild && cp "$GITHUB_WORKSPACE"/firebase/entrada.js ent.js && sed 's/127.0.0.1/10.0.2.2/' "$GITHUB_WORKSPACE"/firebase/pruebas/entrada-prueba.js > e2.js && npx esbuild e2.js --bundle --format=esm --outfile=/tmp/web/js/firebase.js --log-level=error)
(cd /tmp/web && python3 -m http.server 8123 > /dev/null 2>&1 &)
jug() { echo "{\"mapValue\":{\"fields\":{\"ms\":{\"integerValue\":\"$1\"},\"e\":{\"integerValue\":\"$2\"},\"k\":{\"stringValue\":\"$3\"},\"d\":{\"integerValue\":\"$4\"},\"n\":{\"stringValue\":\"1\"},\"nom\":{\"stringValue\":\"$5\"}}}}"; }
lado='{"mapValue":{"fields":{"js":{"mapValue":{"fields":{}}}}}}'
pon() { # directo, jugadas
  curl -sf -X PATCH -H 'Authorization: Bearer owner' -H 'content-type: application/json' "$D/$ID" -d "{\"fields\":{\"j\":{\"integerValue\":\"5\"},\"l\":{\"stringValue\":\"miguel\"},\"v\":{\"stringValue\":\"yoni\"},\"ent\":{\"nullValue\":null},\"conc\":{\"integerValue\":\"0\"},\"e0\":$lado,\"e1\":$lado,\"estado\":{\"stringValue\":\"abierta\"},\"directo\":{\"booleanValue\":$1},\"cambiada\":{\"timestampValue\":\"$(date -u +%FT%TZ)\"},\"jugadas\":{\"arrayValue\":{\"values\":[$2]}}}}" > /dev/null || mal "escribir en la base"; }
T=$(date +%s)000; A=$(jug $T 0 t 0 Parrondo)
"$ANDROID_HOME/emulator/emulator" -avd p -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect > salida/emulador.txt 2>&1 &
PATH="$ANDROID_HOME/platform-tools:$PATH"
adb() { timeout 25 "$ANDROID_HOME/platform-tools/adb" "$@"; }
for i in $(seq 50); do [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ] && listo=1 && break; sleep 4; done
tail -15 salida/emulador.txt; [ "$listo" = 1 ] || { mal "el emulador no arranca"; pkill -f qemu; pkill -f fs.jar; exit 1; }; sleep 10
foto() { adb exec-out screencap -p > "salida/$1.png"; }
avisos() { adb shell dumpsys notification --noredact | grep -o 'android.title=String ([^)]*)' | sort -u; }
espera() { for i in $(seq 12); do avisos | grep -qF "$1" && return 0; sleep 3; done; return 1; }
toca() { for i in $(seq 7); do adb shell uiautomator dump /sdcard/v.xml > /dev/null 2>&1; b=$(adb shell cat /sdcard/v.xml | grep -oP "(text|content-desc)=\"${2-[^\"]*}$1${2-[^\"]*}\"[^>]*?bounds=\"\K[^\"]+" | head -1); if [ -n "$b" ]; then read -r x1 y1 x2 y2 <<< "$(echo "$b" | tr -c '0-9' ' ')"; adb shell input tap $(((x1+x2)/2)) $(((y1+y2)/2)); return 0; fi; sleep 3; done; mal "no encuentro «$1» en pantalla"; adb shell cat /sdcard/v.xml | head -c 3000; return 1; }
pon true "$A"
adb install -r android/app/build/outputs/apk/debug/app-debug.apk && ok instalada || mal instalar
for i in $(seq 20); do adb shell ping -c1 -W1 10.0.2.2 > /dev/null 2>&1 && break; sleep 2; done; sleep 5
adb shell am start -W -n org.semperludens.app/.Principal --es id $ID; sleep 12; foto 1-directo
adb shell uiautomator dump /sdcard/v.xml > /dev/null 2>&1; adb shell cat /sdcard/v.xml | grep -q Reintentar && { toca Reintentar; sleep 6; adb shell am force-stop org.semperludens.app; adb shell am start -W -n org.semperludens.app/.Principal --es id $ID; sleep 10; }
if [ "$1" = archivos ]; then
# El PDF sale a compartir y el botón de una foto abre la galería.
for i in 1 2 3 4; do adb shell input swipe 500 1900 500 300 150; done; sleep 2; foto 7-abajo
toca 'Enviar por WhatsApp en PDF'; sleep 9; foto 8-comparte
adb logcat -d | grep -E 'chromium|FATAL' | cut -c1-300 | tail -25; adb shell dumpsys activity activities | grep -iE 'topResumed|ResumedActivity'
adb shell dumpsys activity activities | grep -iE 'topResumed|ResumedActivity' | grep -qiE 'chooser|resolver' && ok "el PDF se puede enviar" || mal "no sale el menú de compartir"
adb shell input keyevent 4; sleep 2; toca 'Guardar en PDF'; sleep 7; foto 9-guarda
adb shell dumpsys activity activities | grep -iE 'topResumed|ResumedActivity' | grep -qi 'documentsui' && ok "el PDF se puede guardar" || mal "no deja guardar el PDF"
toca 'SAVE'; sleep 4; adb shell ls -l /sdcard/Download /sdcard/Documents | grep -i 'acta' && ok "PDF guardado" || mal "el PDF no está"
resumida() { adb shell dumpsys activity activities | grep -iE 'topResumed|ResumedActivity' | grep -qiE "$1"; }
adb shell am force-stop org.semperludens.app; adb shell am start -W -n org.semperludens.app/.Principal; sleep 8
for i in 1 2; do adb shell input swipe 500 1700 500 900 300; done; sleep 2; toca 'plantillas'; sleep 3; toca 'Loz Chicoz del Zur'; sleep 3; adb shell input swipe 500 1700 500 900 300; sleep 2
toca 'Cambiar la foto de'; sleep 3; foto 10-ventana; toca 'Elegir una foto'; sleep 6; foto 11-galeria
resumida 'documentsui|picker|photos' && ok "se puede elegir una foto" || mal "no abre la galería"
adb logcat -d | grep -E 'AndroidRuntime' | tail -40 > salida/errores.txt; grep -q 'FATAL' salida/errores.txt && mal "se cerró con error" || ok "sin cierres"
adb emu kill; pkill -f fs.jar; pkill -f 'http.server 8123'; exit $fallo
fi
toca 'Avisarme aunque' && sleep 4; foto 2-permiso
toca 'Allow' ''; sleep 8; foto 3-siguiendo
adb shell dumpsys activity services org.semperludens.app | grep -q 'isForeground=true' && ok "sigue el partido en segundo plano" || mal "el seguimiento no arranca"
espera Parrondo && [ "$(adb shell dumpsys notification --noredact | grep -c 'Touchdown de Parrondo')" != 0 ] && mal "avisa de lo que ya había pasado" || ok "no repite lo anterior"
adb shell input keyevent 26; sleep 3
adb shell dumpsys deviceidle force-idle; adb shell dumpsys battery unplug
B="$A,$(jug $((T+1000)) 1 t 0 'Klaus Barbie')"; pon true "$B"
espera 'Klaus Barbie' && ok "avisa con el móvil bloqueado y en reposo profundo" || mal "no llega el aviso con el móvil bloqueado"
C="$B,$(jug $((T+2000)) 0 hc 16 Brontoxu)"; pon true "$C"; espera Brontoxu && ok "avisa de una muerte" || mal "no avisa de la muerte"
adb shell input keyevent 224; sleep 3; foto 4-bloqueado
adb shell dumpsys deviceidle unforce; adb shell wm dismiss-keyguard; sleep 2; adb shell cmd statusbar expand-notifications; sleep 3; foto 5-avisos
toca 'Klaus Barbie'; sleep 6; foto 6-abre
adb shell am kill org.semperludens.app
pon false "$C"; adb shell input keyevent 3; espera 'Final de la' && ok "avisa del final" || mal "no avisa del final"
sleep 6; adb shell dumpsys activity services org.semperludens.app | grep -q 'isForeground=true' && mal "sigue encendido al acabar" || ok "se apaga solo al acabar"
avisos; adb logcat -d | grep -E 'AndroidRuntime|Directo ' | tail -40 > salida/errores.txt; grep -q 'FATAL' salida/errores.txt && mal "se cerró con error" || ok "sin cierres"
adb emu kill; pkill -f fs.jar; pkill -f 'http.server 8123'; exit $fallo
