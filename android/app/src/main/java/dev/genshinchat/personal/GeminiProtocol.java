package dev.genshinchat.personal;

import org.json.*;

/** Pure protocol code, covered by JVM tests. No API keys, logging or network here. */
final class GeminiProtocol {
    static final class Failure extends Exception { final String code; Failure(String code) { super(code); this.code = code; } }
    static JSONObject request(String system, JSONArray contents) throws Exception {
        if (system == null || system.length() > 6000 || contents == null || contents.length() < 1 || contents.length() > 1000) throw new Failure("SERVICE");
        int size = 0; String previous = "model";
        for (int i = 0; i < contents.length(); i++) {
            JSONObject content = contents.getJSONObject(i); String role = content.getString("role");
            if (!(role.equals("user") || role.equals("model")) || role.equals(previous)) throw new Failure("SERVICE");
            JSONArray parts = content.getJSONArray("parts");
            if (parts.length() != 1 || parts.getJSONObject(0).length() != 1) throw new Failure("SERVICE");
            String text = parts.getJSONObject(0).getString("text"); size += text.length();
            if (text.trim().isEmpty()) throw new Failure("SERVICE"); previous = role;
        }
        if (size > 24000 || !previous.equals("user")) throw new Failure("SERVICE");
        // No tools, paid fallback models, SDK telemetry or automatic retry.
        return new JSONObject().put("systemInstruction", new JSONObject().put("parts", new JSONArray().put(new JSONObject().put("text", system))))
            .put("contents", contents).put("generationConfig", new JSONObject().put("maxOutputTokens", 8192));
    }
    static String error(int status) {
        if (status == 401) return "INVALID_KEY";
        if (status == 403) return "PERMISSION_DENIED";
        if (status == 404 || status == 410) return "MODEL_UNAVAILABLE";
        if (status == 408 || status == 504) return "TIMEOUT";
        if (status == 429) return "QUOTA";
        return "SERVICE";
    }
    static String error(int status, String body) {
        if (status == 400 || status == 401 || status == 403) {
            try {
                JSONArray details = new JSONObject(body).getJSONObject("error").optJSONArray("details");
                if (details != null) for (int i = 0; i < details.length(); i++) {
                    String reason = details.getJSONObject(i).optString("reason");
                    if (reason.equals("API_KEY_INVALID") || reason.equals("API_KEY_EXPIRED")) return "INVALID_KEY";
                }
            } catch (Exception ignored) { /* No untrusted messages are returned. */ }
        }
        return error(status);
    }
    static JSONObject response(JSONObject data) throws Exception {
        if (data.optJSONObject("promptFeedback") != null && !data.getJSONObject("promptFeedback").optString("blockReason").isEmpty()) throw new Failure("BLOCKED");
        JSONArray candidates = data.optJSONArray("candidates");
        if (candidates == null || candidates.length() == 0) throw new Failure("BLOCKED");
        JSONObject candidate = candidates.getJSONObject(0);
        String finish = candidate.optString("finishReason");
        if (!(finish.equals("STOP") || finish.equals("MAX_TOKENS"))) throw new Failure("BLOCKED");
        JSONObject content = candidate.optJSONObject("content"); StringBuilder text = new StringBuilder();
        if (content != null) {
            JSONArray parts = content.optJSONArray("parts");
            if (parts != null) for (int i = 0; i < parts.length(); i++) {
                JSONObject part = parts.getJSONObject(i);
                if (!part.optBoolean("thought", false)) text.append(part.optString("text", ""));
            }
        }
        if (text.toString().trim().isEmpty()) throw new Failure("BLOCKED");
        return new JSONObject().put("text", text.toString()).put("sources", new JSONArray()).put("truncated", finish.equals("MAX_TOKENS"));
    }
}
