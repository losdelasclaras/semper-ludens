package org.semperludens.app;

import org.json.JSONException;
import org.json.JSONObject;

/** Una jugada tal como la guarda la web (js/acta.js). Las frases son las mismas que allí. */
class Jugada {
    final long ms;
    final int e, d;
    final String k, nom;

    Jugada(JSONObject f) throws JSONException {
        ms = num(f, "ms"); e = num(f, "e") == 1 ? 1 : 0; d = (int) num(f, "d");
        k = f.getJSONObject("k").getString("stringValue");
        nom = f.getJSONObject("nom").getString("stringValue");
    }

    private static long num(JSONObject f, String c) {
        JSONObject v = f.optJSONObject(c);
        return v == null ? 0 : v.has("integerValue") ? v.optLong("integerValue") : (long) v.optDouble("doubleValue", 0);
    }

    String cual() { return ms + k + nom; }

    private String gravedad() { return d <= 8 ? "herido leve" : d <= 10 ? "herido grave" : d <= 12 ? "lesión permanente" : d <= 14 ? "secuela" : "muerto"; }

    String frase() {
        switch (k) {
            case "t": return "¡Touchdown de " + nom + "!";
            case "p": return "Pase completado de " + nom;
            case "i": return "Intercepción de " + nom;
            case "m": return nom + ", MVP del partido";
            case "hc": return nom + " causa una herida: " + gravedad();
            case "hr": return nom + " cae: " + gravedad();
            default: return nom + " falla un bloqueo con calavera";
        }
    }

    String foto() {
        switch (k) {
            case "t": return "td";
            case "p": return "pase";
            case "i": return "intercepcion";
            case "m": return "mvp";
            case "hc": case "hr": return d > 14 ? "muerte" : "herida";
            default: return "calavera";
        }
    }
}
