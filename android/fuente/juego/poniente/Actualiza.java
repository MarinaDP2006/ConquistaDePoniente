// El juego instalado se pone al día solo. Hace lo mismo que `escritorio/actualiza.cjs`: baja del sitio los archivos que cambian, comprueba su huella y los estrena
// al volver a abrir. Si la versión nueva no llega al menú dos veces, vuelve la que traía la aplicación. Las partidas no se tocan.
package juego.poniente;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

final class Actualiza {
    /** Lo que esta aplicación sabe hacer. Si el juego llega a pedir más, su lista trae un número mayor y hay que instalarla otra vez. */
    static final int PROGRAMA = 1, INTENTOS = 2;
    interface Trae { InputStream abre(String f) throws IOException; }

    private final Trae juego;
    private final File datos, piezas;
    private final String sitio;
    private JSONObject base, estado = new JSONObject();
    private Map<String, String> trae = new HashMap<>(), mapa;
    private volatile boolean necesita;

    Actualiza(Trae juego, File datos, String sitio) { this.juego = juego; this.datos = datos; this.sitio = sitio; piezas = new File(datos, "piezas"); }

    synchronized void prepara() {
        try { base = lista(new String(todo(juego.abre("descarga.json"), 1 << 24), StandardCharsets.UTF_8)); } catch (IOException e) { base = null; }
        trae = mapa(base);
        JSONObject e;
        try { e = new JSONObject(new String(todo(new FileInputStream(new File(datos, "estado.json")), 1 << 25), StandardCharsets.UTF_8)); } catch (IOException | JSONException x) { e = new JSONObject(); }
        try {
            String v = base == null ? "" : base.getString("version");
            if (!v.equals(e.optString("base"))) e = new JSONObject().put("base", v); // se ha instalado otra aplicación encima: manda lo que trae
            JSONObject l = vale(e.optJSONObject("lista")), q = vale(e.optJSONObject("espera"));
            int n = e.optInt("intentos", -1);
            if (l != null && n >= INTENTOS) { e.put("mala", l.getString("version")); l = null; } // dos veces sin llegar al menú
            if (q != null) { l = q; n = 0; }
            if (l != null && !completa(l)) l = null;
            if (n >= 0) n++;
            e.remove("espera");
            e.remove("lista");
            if (l != null) e.put("lista", l);
            e.put("intentos", l == null ? -1 : n);
            estado = e;
            mapa = l == null ? null : mapa(l);
        } catch (JSONException x) { estado = new JSONObject(); mapa = null; }
        try { anota(); } catch (IOException x) { /* sin sitio en el teléfono se juega igual */ }
    }

    /** El menú ha salido: la versión nueva se queda. */
    synchronized void sirve() {
        if (estado.optInt("intentos", -1) < 0) return;
        try { estado.put("intentos", -1); anota(); } catch (IOException | JSONException e) { /* se vuelve a intentar al abrir */ }
    }

    InputStream abre(String f) throws IOException {
        if (f.equals("_programa.json")) return new ByteArrayInputStream(dice().getBytes(StandardCharsets.UTF_8));
        Map<String, String> m = mapa;
        if (m == null) return juego.abre(f);
        String h = m.get(f);
        if (h == null) throw new FileNotFoundException(f);
        return h.equals(trae.get(f)) ? juego.abre(f) : new FileInputStream(new File(piezas, h));
    }

    /** Lo que el menú cuenta de la versión. */
    private synchronized String dice() throws IOException {
        try {
            JSONObject t;
            try { t = new JSONObject(new String(todo(juego.abre("_programa.json"), 1 << 16), StandardCharsets.UTF_8)); } catch (IOException e) { t = new JSONObject(); }
            JSONObject l = estado.optJSONObject("lista"), q = estado.optJSONObject("espera");
            if (l != null) t.put("fecha", l.optString("fecha"));
            return t.put("solo", base != null).put("espera", q == null ? JSONObject.NULL : q.optString("fecha")).put("instala", necesita).toString();
        } catch (JSONException e) { throw new IOException(e); }
    }

    /** Mira si hay versión nueva y la baja. Devuelve "al dia", "instalar" o "lista". Se llama fuera del hilo de la pantalla. */
    String busca() throws IOException, JSONException {
        if (base == null) return "al dia";
        JSONObject ya = estado.optJSONObject("lista") != null ? estado.getJSONObject("lista") : base, d = lista(new String(baja("descarga.json", 1 << 24), StandardCharsets.UTF_8));
        if (d == null) throw new IOException("lista rara");
        String v = d.getString("version");
        // las dos fechas vienen en ISO 8601 y en UTC: el orden de las letras es el del tiempo
        if (v.equals(ya.getString("version")) || v.equals(estado.optString("mala")) || d.optString("fecha").compareTo(ya.optString("fecha")) <= 0) return "al dia";
        if (d.optInt("programa", 1) > PROGRAMA) { necesita = true; return "instalar"; }
        if (!piezas.isDirectory() && !piezas.mkdirs()) throw new IOException("sin sitio");
        JSONArray l = d.getJSONArray("ficheros");
        for (int i = 0; i < l.length(); i++) {
            JSONArray f = l.getJSONArray(i);
            String n = f.getString(0), h = f.getString(2);
            File p = new File(piezas, h), t = new File(piezas, h + ".t");
            if (h.equals(trae.get(n)) || p.length() == f.getLong(1) && p.exists()) continue;
            byte[] b = baja(n, f.getInt(1));
            if (b.length != f.getInt(1) || !h.equals(huella(b))) throw new IOException(n + " no cuadra");
            try (FileOutputStream o = new FileOutputStream(t)) { o.write(b); }
            if (!t.renameTo(p)) throw new IOException(n + " no se guarda");
        }
        synchronized (this) { if (!completa(d)) throw new IOException("faltan piezas"); estado.put("espera", d); anota(); limpia(); }
        return "lista";
    }

    private void limpia() throws JSONException {
        Set<String> usa = new HashSet<>(mapa(estado.optJSONObject("lista")).values());
        usa.addAll(mapa(estado.optJSONObject("espera")).values());
        String[] l = piezas.list();
        if (l != null) for (String f : l) if (!usa.contains(f)) new File(piezas, f).delete();
    }

    private boolean completa(JSONObject l) throws JSONException {
        JSONArray a = l.getJSONArray("ficheros");
        for (int i = 0; i < a.length(); i++) { JSONArray f = a.getJSONArray(i); File p = new File(piezas, f.getString(2)); if (!f.getString(2).equals(trae.get(f.getString(0))) && !(p.exists() && p.length() == f.getLong(1))) return false; }
        return true;
    }

    private void anota() throws IOException {
        if (!datos.isDirectory() && !datos.mkdirs()) throw new IOException("sin sitio");
        File t = new File(datos, "estado.json.t");
        try (FileOutputStream o = new FileOutputStream(t)) { o.write(estado.toString().getBytes(StandardCharsets.UTF_8)); }
        if (!t.renameTo(new File(datos, "estado.json"))) throw new IOException("no se guarda");
    }

    private byte[] baja(String f, int tope) throws IOException {
        StringBuilder u = new StringBuilder(sitio);
        for (String p : f.split("/")) u.append(u.length() > sitio.length() ? "/" : "").append(URLEncoder.encode(p, "UTF-8").replace("+", "%20"));
        HttpURLConnection c = (HttpURLConnection) new URL(u.toString()).openConnection();
        c.setConnectTimeout(120000);
        c.setReadTimeout(120000);
        c.setUseCaches(false);
        try { if (c.getResponseCode() != 200) throw new IOException(f + " " + c.getResponseCode()); return todo(c.getInputStream(), tope); } finally { c.disconnect(); }
    }

    private static byte[] todo(InputStream e, int tope) throws IOException {
        try (InputStream i = e) { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[65536]; for (int n; (n = i.read(b)) > 0; ) { o.write(b, 0, n); if (o.size() > tope) throw new IOException("demasiado grande"); } return o.toByteArray(); }
    }

    private static String huella(byte[] b) throws IOException {
        try { StringBuilder s = new StringBuilder(); for (byte x : MessageDigest.getInstance("SHA-256").digest(b)) s.append(String.format("%02x", x)); return s.toString(); } catch (java.security.NoSuchAlgorithmException e) { throw new IOException(e); }
    }

    private static Map<String, String> mapa(JSONObject l) {
        Map<String, String> m = new HashMap<>();
        try { if (l != null) { JSONArray a = l.getJSONArray("ficheros"); for (int i = 0; i < a.length(); i++) m.put(a.getJSONArray(i).getString(0), a.getJSONArray(i).getString(2)); } } catch (JSONException e) { m.clear(); }
        return m;
    }

    private static JSONObject lista(String t) { try { return vale(new JSONObject(t)); } catch (JSONException e) { return null; } }

    /** Una lista de fuera solo vale si es exactamente lo que se espera. */
    private static JSONObject vale(JSONObject d) {
        try {
            if (d == null || !d.getString("version").matches("[0-9a-f]{12}")) return null;
            JSONArray l = d.getJSONArray("ficheros");
            boolean inicio = false;
            long n = 0;
            if (l.length() >= 5000) return null;
            for (int i = 0; i < l.length(); i++) {
                JSONArray f = l.getJSONArray(i);
                if (!f.getString(0).matches("\\w[\\w.@-]*(/\\w[\\w.@-]*)*") || f.getLong(1) < 0 || f.getLong(1) > 200000000L || !f.getString(2).matches("[0-9a-f]{64}")) return null;
                inicio |= f.getString(0).equals("index.html");
                n += f.getLong(1);
            }
            return inicio && n < 2000000000L ? d : null;
        } catch (JSONException e) { return null; }
    }
}
