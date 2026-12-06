package dev.genshinchat.personal;

import java.io.InputStream;
import org.json.JSONArray;
import org.json.JSONObject;

interface RemoteProvider {
    record Request(String endpoint, String keyHeader, String keyPrefix, JSONObject body, boolean stream) {}
    record Answer(String text, boolean truncated) {}

    @FunctionalInterface interface JsonWire { JSONObject get(Request request) throws Exception; }
    @FunctionalInterface interface Delta { void accept(String delta) throws Exception; }

    ProviderId id();
    JSONArray catalog(JsonWire wire) throws Exception;
    Request generation(String model, String instructions, JSONArray turns) throws Exception;
    Answer stream(InputStream input, Delta delta) throws Exception;

    static String modelId(String value) {
        if (value == null || !value.matches("[A-Za-z0-9][A-Za-z0-9_.:-]{0,159}"))
            throw new IllegalArgumentException();
        return value;
    }

    static boolean validModel(String value) {
        try { modelId(value); return true; } catch (IllegalArgumentException ignored) { return false; }
    }

    static boolean contains(JSONArray arr, String value) {
        if (arr != null) for (int index = 0; index < arr.length(); index++) if (value.equals(arr.optString(index))) return true;
        return false;
    }

    static JSONObject model(String id, String name, int inputLimit) throws Exception {
        return new JSONObject().put("id", modelId(id)).put("label", StoreValues.text(name, 200, false))
            .put("inputLimit", Math.max(0, inputLimit));
    }
}
