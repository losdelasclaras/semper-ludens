package org.semperludens.app;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Abre la web del club a pantalla completa. El contenido se actualiza solo, sin reinstalar. */
public class Principal extends Activity {
    private static final String SITIO = BuildConfig.SITIO;
    /** Partido que se está mirando ahora mismo, para no avisar de lo que ya se ve en pantalla. */
    static volatile String viendo;
    private boolean delante;
    private String[] pedido;
    private WebView web;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        web = new WebView(this);
        setContentView(web);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true);
        web.addJavascriptInterface(new Movil(), "Movil");
        web.setDownloadListener((u, a, c, t, n) -> fuera(Uri.parse(u)));
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (u.toString().startsWith(SITIO)) return false;
                fuera(u);
                return true;
            }

            @Override
            public void doUpdateVisitedHistory(WebView v, String u, boolean r) { mirando(); }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (!r.isForMainFrame()) return;
                v.loadDataWithBaseURL(SITIO, "<meta name=viewport content='width=device-width'><body style='background:#3e2018;color:#fff;font:18px sans-serif;padding:32px'>"
                    + "<p>No hay conexión y todavía no hay datos guardados.</p><p><a style='color:#fff' href='" + SITIO + "'>Reintentar</a></p>", "text/html", "utf-8", null);
            }
        });
        if (estado == null || web.restoreState(estado) == null) web.loadUrl(SITIO + partido(getIntent()));
    }

    private void fuera(Uri u) {
        if ("https".equals(u.getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* sin navegador */ }
    }

    private static boolean vale(String id) { return id != null && id.matches("[a-z0-9]{16,40}"); }
    private static String partido(Intent i) { String id = i.getStringExtra("id"); return vale(id) ? "#directo/" + id : ""; }
    private void mirando() { String u = web.getUrl(); int n = u == null ? -1 : u.indexOf("#directo/"); viendo = delante && n >= 0 ? u.substring(n + 9) : null; }

    @Override
    protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); if (!partido(i).isEmpty()) web.loadUrl(SITIO + partido(i)); }
    @Override
    protected void onResume() { super.onResume(); delante = true; web.onResume(); mirando(); }
    @Override
    protected void onPause() { delante = false; mirando(); web.onPause(); super.onPause(); }

    /** Lo que la web puede pedirle al móvil. Dentro de la app solo se abre la web del club. */
    private class Movil {
        @JavascriptInterface
        public int version() { return BuildConfig.VERSION_CODE; }
        @JavascriptInterface
        public boolean siguiendo(String id) { return Directo.partidos(Principal.this).has(id); }
        @JavascriptInterface
        public void sigue(String id, String l, String v) {
            if (!vale(id)) return;
            runOnUiThread(() -> {
                pedido = new String[]{id, l, v};
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
                else sigueYa();
            });
        }
        @JavascriptInterface
        public void deja(String id) { runOnUiThread(() -> { Directo.quita(Principal.this, id); startForegroundService(new Intent(Principal.this, Directo.class).setAction(Directo.DEJA).putExtra("id", id)); cambia(true); }); }
        @JavascriptInterface
        public void comparte(String t) { runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t), null))); }
        @JavascriptInterface
        public void imprime(String t) { runOnUiThread(() -> getSystemService(PrintManager.class).print(t, web.createPrintDocumentAdapter(t), new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4.asLandscape()).build())); }
    }

    private void sigueYa() {
        Directo.apunta(this, pedido[0], pedido[1], pedido[2]);
        startForegroundService(new Intent(this, Directo.class).setAction(Directo.SIGUE).putExtra("id", pedido[0]));
        cambia(true);
    }
    private void cambia(boolean permiso) { web.evaluateJavascript("dispatchEvent(new CustomEvent('movil',{detail:" + permiso + "}))", null); }

    @Override
    public void onRequestPermissionsResult(int n, String[] p, int[] r) {
        if (pedido == null) return;
        if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) sigueYa(); else cambia(false);
    }

    @Override
    protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }

    @Override
    public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
}
