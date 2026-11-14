package dev.genshinchat.personal;

import org.json.*;
import java.util.*;

/** Persistent, native-enforced budget. Stores only allowlisted technical metadata. */
final class DiagnosticSession {
    interface Store { String read() throws Exception; void write(String value) throws Exception; }
    interface Clock { long elapsed(); int boot(); }
    static final int LIMIT = 3, TOKENS = 1024;
    static final long GAP_MS = 60000;
    private static final List<String> KINDS = Arrays.asList("model", "minimal", "varesa");
    private static final List<String> STAGES = Arrays.asList("LOCAL", "AUTH", "CONNECT", "WRITE", "READ", "HTTP", "JSON", "MODEL", "RESPONSE", "COMPLETE");
    private static final Set<String> CODES = new HashSet<>(Arrays.asList("RUNNING", "INTERRUPTED", "METADATA_OK", "TEXT_OK", "NO_KEY", "KEY_FORMAT", "STORAGE", "INVALID_KEY", "PERMISSION_DENIED", "MODEL_UNAVAILABLE", "REQUEST_INVALID", "QUOTA", "HTTP_TIMEOUT", "SERVER_TIMEOUT", "SERVICE_INTERNAL", "SERVICE_UNAVAILABLE", "SERVICE", "CONNECT_TIMEOUT", "WRITE_TIMEOUT", "READ_TIMEOUT", "DNS_ERROR", "TLS_ERROR", "NETWORK_ERROR", "JSON_INVALID", "EMPTY_RESPONSE", "RESPONSE_INVALID", "BLOCKED"));
    private final Store store;
    private final Clock clock;
    private JSONObject state;
    private boolean running, storageWarning;
    private int normalRequests;
    private long recoveredUntil;

    DiagnosticSession(Store store, Clock clock) throws Exception {
        this.store = store; this.clock = clock;
        String data = store.read();
        state = data == null ? new JSONObject().put("version", 1).put("active", false).put("results", new JSONArray()).put("lastAt", -1).put("lastBoot", -1) : validate(new JSONObject(data));
        // An interrupted attempt remains consumed. Never replay a request after process death.
        JSONArray results = state.getJSONArray("results");
        boolean interrupted = false;
        for (int i = 0; i < results.length(); i++) {
            JSONObject result = results.getJSONObject(i);
            if ("RUNNING".equals(result.getString("code"))) { result.put("code", "INTERRUPTED").put("stage", "LOCAL"); interrupted = true; }
        }
        if (state.getLong("lastAt") >= 0 && (interrupted || clock.boot() < 0 || clock.boot() != state.getInt("lastBoot") || clock.elapsed() < state.getLong("lastAt"))) recoveredUntil = clock.elapsed() + GAP_MS;
    }
    private static String allowed(String value, Collection<String> values) throws Exception {
        if (!values.contains(value)) throw new GeminiProtocol.Failure("STORAGE"); return value;
    }
    private static JSONObject safeResult(JSONObject source, int index) throws Exception {
        if (!KINDS.get(index).equals(source.getString("test"))) throw new GeminiProtocol.Failure("STORAGE");
        Object status = source.get("httpStatus");
        if (status != JSONObject.NULL && (!(status instanceof Number) || ((Number)status).intValue() < 100 || ((Number)status).intValue() > 599)) throw new GeminiProtocol.Failure("STORAGE");
        long duration = source.getLong("durationMs");
        if (duration < 0 || duration > 86400000) throw new GeminiProtocol.Failure("STORAGE");
        String finish = allowed(source.getString("finishReason"), GeminiProtocol.FINISH_REASONS);
        return new JSONObject().put("test", KINDS.get(index)).put("httpStatus", status).put("durationMs", duration)
            .put("stage", allowed(source.getString("stage"), STAGES)).put("code", allowed(source.getString("code"), CODES))
            .put("finishReason", finish).put("expectedOK", source.optBoolean("expectedOK", false));
    }
    private static JSONObject validate(JSONObject source) throws Exception {
        if (source.getInt("version") != 1 || source.getLong("lastAt") < -1 || source.getInt("lastBoot") < -1) throw new GeminiProtocol.Failure("STORAGE");
        JSONArray input = source.getJSONArray("results"), results = new JSONArray();
        if (input.length() > LIMIT) throw new GeminiProtocol.Failure("STORAGE");
        for (int i = 0; i < input.length(); i++) results.put(safeResult(input.getJSONObject(i), i));
        return new JSONObject().put("version", 1).put("active", source.getBoolean("active")).put("results", results)
            .put("lastAt", source.getLong("lastAt")).put("lastBoot", source.getInt("lastBoot"));
    }
    private JSONObject copy() throws Exception { return new JSONObject(state.toString()); }
    private void commit(JSONObject next) throws Exception {
        store.write(next.toString()); state = next;
    }
    synchronized long waitMs() throws Exception {
        long last = state.getLong("lastAt"), now = clock.elapsed();
        if (last < 0) return 0;
        if (recoveredUntil > 0) return Math.max(0, recoveredUntil - now);
        return Math.max(0, GAP_MS - Math.max(0, now - last));
    }
    synchronized void beginNormal() throws Exception {
        if (state.getBoolean("active")) throw new GeminiProtocol.Failure("DIAGNOSTIC_ACTIVE");
        normalRequests++;
    }
    synchronized void endNormal() { normalRequests = Math.max(0, normalRequests - 1); }
    synchronized void start() throws Exception {
        if (running || normalRequests > 0 || state.getBoolean("active")) throw new GeminiProtocol.Failure("BUSY");
        JSONObject next = copy().put("active", true).put("results", new JSONArray());
        commit(next); storageWarning = false;
    }
    synchronized void finish() throws Exception {
        if (running) throw new GeminiProtocol.Failure("BUSY");
        commit(copy().put("active", false));
    }
    private synchronized int reserve(String kind) throws Exception {
        if (!state.getBoolean("active")) throw new GeminiProtocol.Failure("DIAGNOSTIC_INACTIVE");
        if (running) throw new GeminiProtocol.Failure("BUSY");
        int count = state.getJSONArray("results").length();
        if (count >= LIMIT) throw new GeminiProtocol.Failure("DIAGNOSTIC_LIMIT");
        if (!KINDS.get(count).equals(kind)) throw new GeminiProtocol.Failure("DIAGNOSTIC_ORDER");
        // Read the native result, not a UI flag or an exact match of the response to "OK".
        if (kind.equals("varesa") && !"TEXT_OK".equals(state.getJSONArray("results").getJSONObject(1).getString("code")))
            throw new GeminiProtocol.Failure("DIAGNOSTIC_PREREQUISITE");
        if (waitMs() > 0) throw new GeminiProtocol.Failure("DIAGNOSTIC_COOLDOWN");
        JSONObject next = copy();
        next.getJSONArray("results").put(record(kind, null, 0, "LOCAL", "RUNNING", "NONE", false));
        next.put("lastAt", clock.elapsed()).put("lastBoot", clock.boot());
        commit(next); running = true; recoveredUntil = 0;
        return count;
    }
    private static JSONObject record(String kind, Integer status, long duration, String stage, String code, String finish, boolean ok) throws Exception {
        return new JSONObject().put("test", kind).put("httpStatus", status == null ? JSONObject.NULL : status).put("durationMs", Math.min(86400000, Math.max(0, duration)))
            .put("stage", stage).put("code", code).put("finishReason", finish).put("expectedOK", ok);
    }
    void run(String kind, String varesaSystem, GeminiClient client) throws Exception {
        if ("varesa".equals(kind) && (varesaSystem == null || varesaSystem.isEmpty() || varesaSystem.length() > 6000)) throw new GeminiProtocol.Failure("REQUEST_INVALID");
        int index = reserve(kind); JSONObject result;
        try {
            GeminiClient.Result response;
            if (kind.equals("model")) response = client.checkDetailed();
            else {
                String message = kind.equals("minimal") ? "Responde únicamente con la palabra OK" : "Hola, Varesa. ¿Cómo estás?";
                JSONArray contents = new JSONArray().put(new JSONObject().put("role", "user").put("parts", new JSONArray().put(new JSONObject().put("text", message))));
                response = client.generateDetailed(kind.equals("minimal") ? null : varesaSystem, contents, TOKENS);
            }
            boolean ok = kind.equals("minimal") && response.value.optString("text").trim().equals("OK");
            result = record(kind, response.status, response.duration, "COMPLETE", kind.equals("model") ? "METADATA_OK" : "TEXT_OK", response.finish, ok);
        } catch (GeminiProtocol.Failure error) {
            result = record(kind, error.httpStatus, error.duration, error.stage, CODES.contains(error.code) ? error.code : "SERVICE", error.finish, false);
        } catch (Exception ignored) { result = record(kind, null, 0, "LOCAL", "SERVICE", "NONE", false); }
        synchronized (this) {
            JSONObject next = copy(); next.getJSONArray("results").put(index, safeResult(result, index));
            // Also wait a full minute after completion, even if the request itself was slow.
            next.put("lastAt", clock.elapsed()).put("lastBoot", clock.boot());
            try { commit(next); }
            catch (Exception ignored) { state = next; storageWarning = true; /* The reserved slot is already durable. */ }
            finally { running = false; }
        }
    }
    synchronized JSONObject status() throws Exception {
        return new JSONObject().put("active", state.getBoolean("active")).put("running", running).put("attempts", state.getJSONArray("results").length())
            .put("limit", LIMIT).put("waitMs", waitMs()).put("model", GeminiClient.MODEL).put("apiVersion", GeminiClient.API_VERSION).put("thinkingLevel", GeminiProtocol.THINKING_LEVEL)
            .put("results", new JSONArray(state.getJSONArray("results").toString())).put("storageWarning", storageWarning).put("report", report());
    }
    synchronized String report() throws Exception {
        StringBuilder text = new StringBuilder("Genshin Chat — Diagnóstico Hydrogen\nVersión: 0.0.1-hydrogen-diagnostico.6-debug\nModelo: " + GeminiClient.MODEL + "\nVersión API: " + GeminiClient.API_VERSION + "\nRazonamiento: " + GeminiProtocol.THINKING_LEVEL + "\nTimeout conexión/lectura: 15000/60000 ms\nLímite de salida diagnóstico: " + TOKENS + " tokens\n");
        JSONArray results = state.getJSONArray("results");
        for (int i = 0; i < results.length(); i++) {
            JSONObject r = results.getJSONObject(i);
            String label = i == 0 ? "Modelo (GET; no prueba generación)" : i == 1 ? "Generación mínima (POST)" : "Varesa sin historial (POST)";
            text.append("\nPrueba: ").append(label).append("\nHTTP: ").append(r.isNull("httpStatus") ? "sin respuesta HTTP" : r.getInt("httpStatus"))
                .append("\nDuración: ").append(r.getLong("durationMs")).append(" ms\nEtapa: ").append(r.getString("stage"))
                .append("\nResultado: ").append(r.getString("code")).append("\nFinalización: ").append(r.getString("finishReason")).append('\n');
            if (i == 1 && "TEXT_OK".equals(r.getString("code"))) text.append("Respuesta coincide con OK: ").append(r.getBoolean("expectedOK") ? "sí" : "no").append('\n');
        }
        if (results.length() == 2 && !"TEXT_OK".equals(results.getJSONObject(1).getString("code")))
            text.append("\nVaresa no habilitada: el POST mínimo no recibió texto válido. No se envió la tercera prueba.\n");
        return text.append("\nIntentos reservados: ").append(results.length()).append("/3\nSesión: ").append(state.getBoolean("active") ? "activa" : "cerrada")
            .append(storageWarning ? "\nAviso: el último resultado solo pudo conservarse en memoria." : "")
            .append("\nSin claves, contenidos, cabeceras ni datos personales. Copia local, sin envío automático.").toString();
    }
}
