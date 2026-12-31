package org.semperludens.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Abre la web del club a pantalla completa. El contenido se actualiza solo, sin reinstalar. */
public class Principal extends Activity {
    private static final String SITIO = "https://losdelasclaras.github.io/semper-ludens/";
    private WebView web;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        web = new WebView(this);
        setContentView(web);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (u.toString().startsWith(SITIO)) return false;
                if ("https".equals(u.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* sin navegador */ }
                }
                return true;
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (!r.isForMainFrame()) return;
                v.loadDataWithBaseURL(SITIO, "<meta name=viewport content='width=device-width'><body style='background:#3e2018;color:#fff;font:18px sans-serif;padding:32px'>"
                    + "<p>No hay conexión y todavía no hay datos guardados.</p><p><a style='color:#fff' href='" + SITIO + "'>Reintentar</a></p>", "text/html", "utf-8", null);
            }
        });
        if (estado == null || web.restoreState(estado) == null) web.loadUrl(SITIO);
    }

    @Override
    protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }

    @Override
    public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
}
