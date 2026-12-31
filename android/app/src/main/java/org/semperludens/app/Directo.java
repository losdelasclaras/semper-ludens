package org.semperludens.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.IBinder;
import android.os.PowerManager;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Sigue partidos en directo con el móvil bloqueado: mira el acta cada medio minuto y avisa de cada jugada nueva. */
public class Directo extends Service {
    static final String SIGUE = "sigue", DEJA = "deja";
    private static final String CANAL_FIJO = "siguiendo", CANAL = "jugadas";
    private static final int FIJA = 1;
    private static final long CADA = BuildConfig.CADA_MS, OLVIDO = 6 * 3600_000L;
    private Handler tarea;
    private HandlerThread hilo;
    private PowerManager.WakeLock despierto;
    private final Map<String, Bitmap> fotos = new HashMap<>();

    /** Partidos que se siguen: id -> {l, v, desde, vistas}. */
    static synchronized JSONObject partidos(Context c) {
        try { return new JSONObject(c.getSharedPreferences("directo", MODE_PRIVATE).getString("partidos", "{}")); } catch (JSONException e) { return new JSONObject(); }
    }
    private static synchronized void guarda(Context c, JSONObject p) { c.getSharedPreferences("directo", MODE_PRIVATE).edit().putString("partidos", p.toString()).apply(); }

    static synchronized void apunta(Context c, String id, String l, String v) {
        JSONObject p = partidos(c);
        try { if (!p.has(id)) p.put(id, new JSONObject().put("l", l).put("v", v).put("desde", System.currentTimeMillis())); } catch (JSONException e) { return; }
        guarda(c, p);
    }
    static synchronized void quita(Context c, String id) { JSONObject p = partidos(c); p.remove(id); guarda(c, p); }
    /** Guarda lo visto solo si el partido se sigue todavía. */
    private static synchronized void visto(Context c, String id, JSONObject x) throws JSONException { JSONObject p = partidos(c); if (p.has(id)) guarda(c, p.put(id, x)); }

    @Override
    public void onCreate() {
        super.onCreate();
        NotificationManager nm = getSystemService(NotificationManager.class);
        NotificationChannel f = new NotificationChannel(CANAL_FIJO, "Siguiendo un partido", NotificationManager.IMPORTANCE_LOW);
        NotificationChannel j = new NotificationChannel(CANAL, "Jugadas en directo", NotificationManager.IMPORTANCE_HIGH);
        j.enableVibration(true);
        j.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(f);
        nm.createNotificationChannel(j);
        hilo = new HandlerThread("directo");
        hilo.start();
        tarea = new Handler(hilo.getLooper());
        despierto = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "semperludens:directo");
        despierto.setReferenceCounted(false);
    }

    @Override
    public int onStartCommand(Intent i, int f, int n) {
        try {
            Notification x = fija("Conectando con el partido…");
            if (Build.VERSION.SDK_INT >= 29) startForeground(FIJA, x, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC); else startForeground(FIJA, x);
        } catch (RuntimeException e) { Log.w("Directo", e); stopSelf(); return START_NOT_STICKY; }
        String id = i == null ? null : i.getStringExtra("id");
        if (i != null && DEJA.equals(i.getAction())) { if (id == null) guarda(this, new JSONObject()); else quita(this, id); }
        if (partidos(this).length() == 0) { stopSelf(); return START_NOT_STICKY; }
        despierto.acquire(OLVIDO);
        tarea.removeCallbacksAndMessages(null);
        tarea.post(this::mira);
        return START_STICKY;
    }

    private void mira() {
        StringBuilder estado = new StringBuilder();
        JSONObject p = partidos(this);
        List<String> ids = new ArrayList<>();
        for (java.util.Iterator<String> it = p.keys(); it.hasNext(); ) ids.add(it.next());
        for (String id : ids) {
            String s = p.optJSONObject(id).optString("l") + " – " + p.optJSONObject(id).optString("v");
            try { s = uno(id, p.getJSONObject(id)); } catch (IOException | JSONException | RuntimeException e) { Log.w("Directo", "Sin datos: " + e); }
            if (s != null) estado.append(estado.length() == 0 ? "" : "\n").append(s);
        }
        if (partidos(this).length() == 0) { stopSelf(); return; }
        getSystemService(NotificationManager.class).notify(FIJA, fija(estado.toString()));
        tarea.postDelayed(this::mira, CADA);
    }

    /** Lee un partido, avisa de lo nuevo y devuelve su marcador, o null si ya ha terminado. */
    private String uno(String id, JSONObject x) throws IOException, JSONException {
        String l = x.optString("l"), v = x.optString("v");
        byte[] b = baja(BuildConfig.BASE + "/actas/" + id + "?key=" + BuildConfig.CLAVE + "&mask.fieldPaths=jugadas&mask.fieldPaths=directo", 2_000_000);
        if (b == null) { quita(this, id); return null; }
        JSONObject c = new JSONObject(new String(b, "UTF-8")).getJSONObject("fields");
        JSONArray a = c.getJSONObject("jugadas").getJSONObject("arrayValue").optJSONArray("values");
        List<Jugada> js = new ArrayList<>();
        for (int i = 0; a != null && i < a.length(); i++) js.add(new Jugada(a.getJSONObject(i).getJSONObject("mapValue").getJSONObject("fields")));
        Collections.sort(js, (m, n) -> Long.compare(m.ms, n.ms));
        JSONArray antes = x.optJSONArray("vistas"), ahora = new JSONArray();
        Set<String> vistas = new HashSet<>();
        for (int i = 0; antes != null && i < antes.length(); i++) vistas.add(antes.getString(i));
        int[] td = {0, 0};
        List<Runnable> avisos = new ArrayList<>();
        for (Jugada j : js) {
            if (j.k.equals("t")) td[j.e]++;
            ahora.put(j.cual());
            if (antes == null || vistas.contains(j.cual()) || id.equals(Principal.viendo)) continue;
            String m = l + " " + td[0] + " – " + td[1] + " " + v;
            avisos.add(() -> avisa(id, j.cual().hashCode(), j.frase(), m, j.foto(), j.ms));
        }
        visto(this, id, x.put("vistas", ahora));
        for (Runnable r : avisos.subList(Math.max(0, avisos.size() - 4), avisos.size())) r.run();
        String m = l + " " + td[0] + " – " + td[1] + " " + v;
        boolean directo = c.has("directo") && c.getJSONObject("directo").optBoolean("booleanValue");
        if (directo && System.currentTimeMillis() - x.optLong("desde") < OLVIDO) return m;
        quita(this, id);
        if (!directo) avisa(id, id.hashCode(), "Final de la retransmisión", m, "mvp", System.currentTimeMillis());
        return null;
    }

    private static byte[] baja(String u, int max) throws IOException {
        HttpURLConnection h = (HttpURLConnection) new URL(u).openConnection();
        h.setConnectTimeout(15000);
        h.setReadTimeout(15000);
        try {
            if (h.getResponseCode() == 404) return null;
            if (h.getResponseCode() != 200) throw new IOException("HTTP " + h.getResponseCode());
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] t = new byte[16384];
            try (InputStream i = h.getInputStream()) { for (int n; (n = i.read(t)) > 0; ) { o.write(t, 0, n); if (o.size() > max) throw new IOException("Demasiado grande"); } }
            return o.toByteArray();
        } finally { h.disconnect(); }
    }

    private PendingIntent abre(String id) {
        Intent i = new Intent(this, Principal.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (id != null) i.putExtra("id", id);
        return PendingIntent.getActivity(this, id == null ? 0 : id.hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private Notification fija(String t) {
        PendingIntent deja = PendingIntent.getService(this, 1, new Intent(this, Directo.class).setAction(DEJA), PendingIntent.FLAG_IMMUTABLE);
        JSONObject p = partidos(this);
        return new Notification.Builder(this, CANAL_FIJO).setSmallIcon(R.drawable.aviso).setColor(0xFFC2242F).setContentTitle("Siguiendo en directo").setContentText(t)
            .setStyle(new Notification.BigTextStyle().bigText(t)).setOngoing(true).setOnlyAlertOnce(true).setContentIntent(abre(p.length() == 1 ? p.keys().next() : null))
            .addAction(new Notification.Action.Builder(null, "Dejar de seguir", deja).build()).build();
    }

    private void avisa(String id, int n, String titulo, String texto, String foto, long ms) {
        Notification.Builder b = new Notification.Builder(this, CANAL).setSmallIcon(R.drawable.aviso).setColor(0xFFC2242F).setContentTitle(titulo).setContentText(texto)
            .setWhen(ms).setShowWhen(true).setAutoCancel(true).setVisibility(Notification.VISIBILITY_PUBLIC).setCategory(Notification.CATEGORY_EVENT).setContentIntent(abre(id));
        Bitmap f = fotos.get(foto);
        if (f == null) try {
            byte[] d = baja(BuildConfig.SITIO + "img/directo/" + foto + ".jpg", 1_000_000);
            if (d != null && (f = BitmapFactory.decodeByteArray(d, 0, d.length)) != null) fotos.put(foto, f = Bitmap.createScaledBitmap(f, 480, 480, true));
        } catch (IOException e) { Log.w("Directo", "Sin imagen: " + e); }
        if (f != null) b.setLargeIcon(f).setStyle(new Notification.BigPictureStyle().bigPicture(f).bigLargeIcon((Bitmap) null).setSummaryText(texto));
        // El 1 es el aviso fijo.
        getSystemService(NotificationManager.class).notify(n == FIJA ? 2 : n, b.build());
    }

    @Override
    public void onTimeout(int startId, int tipo) { stopSelf(); }

    @Override
    public void onDestroy() {
        hilo.quit();
        if (despierto.isHeld()) despierto.release();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent i) { return null; }
}
