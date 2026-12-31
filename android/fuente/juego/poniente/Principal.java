// La aplicación de Android: el juego entero va dentro y se lee del propio aparato. No abre puertos ni necesita internet. Si la hay, se pone al día solo (Actualiza.java).
package juego.poniente;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

public class Principal extends Activity {
    // Google reserva este nombre para las páginas que viven dentro de una aplicación: nadie más puede servirlo.
    static final String CASA = "appassets.androidplatform.net", JUEGO = "https://" + CASA + "/juego/";
    static final int TRAE = 1, LLEVA = 2;
    static final Map<String, String> TIPO = new HashMap<>();
    static {
        String[] t = { "html", "text/html", "js", "text/javascript", "css", "text/css", "json", "application/json", "webmanifest", "application/manifest+json", "svg", "image/svg+xml", "png", "image/png", "webp", "image/webp", "jpg", "image/jpeg", "woff2", "font/woff2", "mp3", "audio/mpeg", "wasm", "application/wasm" };
        for (int i = 0; i < t.length; i += 2) TIPO.put(t[i], t[i + 1]);
    }

    private WebView web;
    private ValueCallback<Uri[]> elige;
    private String partidas;
    private long atras;
    private Actualiza nueva;
    private boolean mirado;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        String sitio = prueba() ? getIntent().getStringExtra("sitio") : null;
        nueva = new Actualiza(new Actualiza.Trae() { @Override public InputStream abre(String f) throws IOException { return getAssets().open("juego/" + f); } }, new File(getNoBackupFilesDir(), "version") /* fuera de la copia de Google: ahí solo caben las partidas */, sitio != null ? sitio : "https://conquista-de-poniente.onrender.com/");
        nueva.prepara();
        monta();
    }

    private boolean prueba() { return (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0; }

    @SuppressLint("SetJavaScriptEnabled")
    private void monta() {
        if (prueba()) WebView.setWebContentsDebuggingEnabled(true);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(15, 13, 12));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // aquí viven las partidas
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        web.addJavascriptInterface(new Aparato(), "Aparato");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) { return CASA.equals(q.getUrl().getHost()) ? lee(q) : null; }
            // dentro solo vive el juego; un enlace se abre en el navegador de siempre
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
                if (CASA.equals(q.getUrl().getHost())) return false;
                if ("https".equals(q.getUrl().getScheme()) && "github.com".equals(q.getUrl().getHost())) lanza(new Intent(Intent.ACTION_VIEW, q.getUrl()), 0);
                return true;
            }
            @Override public void onPageFinished(WebView v, String u) { mira(v, 0); }
            // si Android se queda sin memoria y mata la página, se vuelve a abrir: la partida está guardada
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { v.destroy(); monta(); return true; }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onCloseWindow(WebView v) { finishAndRemoveTask(); }
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (elige != null) elige.onReceiveValue(null);
                elige = cb;
                if (!lanza(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), TRAE)) { elige = null; return false; }
                return true;
            }
        });
        setContentView(web);
        pantalla();
        web.loadUrl(JUEGO + "index.html" + (prueba() ? "?prueba" : ""));
    }

    private WebResourceResponse lee(WebResourceRequest q) {
        String r = q.getUrl().getPath();
        try {
            if (!"GET".equals(q.getMethod()) || r == null || !r.startsWith("/juego/") || r.contains("..")) throw new IOException(r);
            String f = r.endsWith("/") ? r + "index.html" : r, ext = f.substring(f.lastIndexOf('.') + 1), tipo = TIPO.getOrDefault(ext, "application/octet-stream");
            boolean texto = tipo.startsWith("text/") || tipo.contains("json") || tipo.contains("svg");
            return new WebResourceResponse(tipo, texto ? "utf-8" : null, 200, "OK", Collections.singletonMap("Cache-Control", "no-cache"), nueva.abre(f.substring(7)));
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.<String, String>emptyMap(), new ByteArrayInputStream(new byte[0]));
        }
    }

    /** Con el menú a la vista, la versión estrenada se da por buena; después, y sin prisa, se mira si hay otra. */
    private void mira(final WebView v, final int n) {
        if (mirado || v != web || n > 240) return;
        v.evaluateJavascript("!!document.querySelector('.menu-lista button')", new ValueCallback<String>() { @Override public void onReceiveValue(String s) {
            if (!"true".equals(s)) { v.postDelayed(new Runnable() { @Override public void run() { mira(v, n + 1); } }, 500); return; }
            if (mirado) return;
            mirado = true;
            Thread t = new Thread(new Runnable() { @Override public void run() {
                nueva.sirve();
                String r;
                try { Thread.sleep(prueba() ? 500 : 8000); r = nueva.busca(); } catch (Exception e) { r = "no: " + e.getMessage(); }
                Log.i("Poniente", "actualiza " + r);
                if ("lista".equals(r)) runOnUiThread(new Runnable() { @Override public void run() { if (web != null) web.evaluateJavascript("dispatchEvent(new Event('poniente-nueva'))", null); } });
            } }, "actualiza");
            t.setPriority(Thread.MIN_PRIORITY);
            t.setDaemon(true);
            t.start();
        } });
    }

    private boolean lanza(Intent i, int n) {
        try { if (n == 0) startActivity(i); else startActivityForResult(i, n); return true; } catch (ActivityNotFoundException e) { return false; }
    }

    /** Lo único que la página puede pedirle al teléfono: guardar las partidas en un archivo que elige quien juega. */
    final class Aparato {
        @JavascriptInterface public void guarda(final String nombre, final String texto) {
            runOnUiThread(new Runnable() { @Override public void run() {
                partidas = texto;
                lanza(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, nombre), LLEVA);
            } });
        }
    }

    @Override protected void onActivityResult(int n, int r, Intent d) {
        Uri u = r == RESULT_OK && d != null ? d.getData() : null;
        if (n == TRAE && elige != null) { elige.onReceiveValue(u == null ? null : new Uri[] { u }); elige = null; }
        if (n == LLEVA && partidas != null) {
            String t = partidas;
            partidas = null;
            if (u == null) return;
            try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(t.getBytes(StandardCharsets.UTF_8)); } catch (IOException | RuntimeException e) { Toast.makeText(this, "No se ha podido guardar el archivo.", Toast.LENGTH_LONG).show(); }
        }
    }

    private void pantalla() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) { c.hide(WindowInsets.Type.systemBars()); c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); }
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) { despierta(); pantalla(); } }

    /** Atrás hace lo que Escape en el ordenador: cierra o pausa. Dos veces seguidas, sale. */
    @Override public void onBackPressed() {
        long t = SystemClock.uptimeMillis();
        if (t - atras < 700) { moveTaskToBack(true); return; }
        atras = t;
        web.evaluateJavascript("for (const t of ['keydown', 'keyup']) (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent(t, { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }))", null);
    }

    @Override protected void onPause() { super.onPause(); web.onPause(); web.pauseTimers(); }
    @Override protected void onResume() { super.onResume(); despierta(); pantalla(); }
    /** Si otra aplicación se cruza justo al abrir, Android puede dar el foco sin pasar otra vez por onResume: que la página no se quede dormida. Repetirlo no hace nada. */
    private void despierta() { web.resumeTimers(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
