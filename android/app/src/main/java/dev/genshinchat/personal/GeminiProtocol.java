package dev.genshinchat.personal;

import org.json.*;

/** Pure protocol code, covered by JVM tests. No API keys, logging or network here. */
final class GeminiProtocol {
    static final String THINKING_LEVEL = "LOW";
    // Closed set from Google's generateContent reference; never copy arbitrary server strings.
    static final java.util.List<String> FINISH_REASONS = java.util.Arrays.asList(
        "NONE", "OTHER", "FINISH_REASON_UNSPECIFIED", "STOP", "MAX_TOKENS", "SAFETY", "RECITATION",
        "LANGUAGE", "BLOCKLIST", "PROHIBITED_CONTENT", "SPII", "MALFORMED_FUNCTION_CALL", "IMAGE_SAFETY",
        "IMAGE_PROHIBITED_CONTENT", "IMAGE_OTHER", "NO_IMAGE", "IMAGE_RECITATION", "UNEXPECTED_TOOL_CALL",
        "TOO_MANY_TOOL_CALLS", "MISSING_THOUGHT_SIGNATURE", "MALFORMED_RESPONSE", "ESCALATION",
        "PUP_LIMITED_DISABLED", "CONTINUATION", "MODEL_ARMOR");
    static final class Failure extends Exception {
        final String code;
        Integer httpStatus = null;
        String stage = "LOCAL", finish = "NONE";
        long duration = 0;
        Failure(String code) { super(code); this.code = code; }
        Failure at(Integer status, String stage, long duration) { this.httpStatus = status; this.stage = stage; this.duration = duration; return this; }
    }
    static JSONObject request(String system, JSONArray contents) throws Exception {
        if (system == null) throw new Failure("REQUEST_INVALID");
        return request(system, contents, 8192);
    }
    static JSONObject request(String system, JSONArray contents, int tokens) throws Exception {
        if ((system != null && system.length() > 6000) || tokens < 1 || tokens > 8192 || contents == null || contents.length() < 1 || contents.length() > 1000) throw new Failure("REQUEST_INVALID");
        int size = 0; String previous = "model";
        for (int i = 0; i < contents.length(); i++) {
            JSONObject content = contents.getJSONObject(i); String role = content.getString("role");
            if (!(role.equals("user") || role.equals("model")) || role.equals(previous)) throw new Failure("REQUEST_INVALID");
            JSONArray parts = content.getJSONArray("parts");
            if (parts.length() != 1 || parts.getJSONObject(0).length() != 1) throw new Failure("REQUEST_INVALID");
            String text = parts.getJSONObject(0).getString("text"); size += text.length();
            if (text.trim().isEmpty()) throw new Failure("REQUEST_INVALID"); previous = role;
        }
        if (size > 24000 || !previous.equals("user")) throw new Failure("REQUEST_INVALID");
        // No tools, paid fallback models, SDK telemetry or automatic retry.
        JSONObject config = new JSONObject().put("maxOutputTokens", tokens)
            .put("thinkingConfig", new JSONObject().put("thinkingLevel", THINKING_LEVEL));
        JSONObject result = new JSONObject().put("contents", contents).put("generationConfig", config);
        if (system != null) result.put("systemInstruction", new JSONObject().put("parts", new JSONArray().put(new JSONObject().put("text", system))));
        return result;
    }
    static String error(int status) {
        if (status == 400) return "REQUEST_INVALID";
        if (status == 401) return "INVALID_KEY";
        if (status == 403) return "PERMISSION_DENIED";
        if (status == 404 || status == 410) return "MODEL_UNAVAILABLE";
        if (status == 408) return "HTTP_TIMEOUT";
        if (status == 504) return "SERVER_TIMEOUT";
        if (status == 429) return "QUOTA";
        if (status == 500) return "SERVICE_INTERNAL";
        if (status == 503) return "SERVICE_UNAVAILABLE";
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
        if (data.has("promptFeedback") && data.optJSONObject("promptFeedback") == null) throw new Failure("RESPONSE_INVALID");
        if (data.optJSONObject("promptFeedback") != null && !data.getJSONObject("promptFeedback").optString("blockReason").isEmpty()) throw new Failure("BLOCKED");
        if (data.has("candidates") && data.optJSONArray("candidates") == null) throw new Failure("RESPONSE_INVALID");
        JSONArray candidates = data.optJSONArray("candidates");
        if (candidates == null || candidates.length() == 0) throw new Failure("EMPTY_RESPONSE");
        JSONObject candidate = candidates.getJSONObject(0);
        String finish = candidate.optString("finishReason");
        if (!(finish.equals("STOP") || finish.equals("MAX_TOKENS"))) {
            if (java.util.Arrays.asList("SAFETY", "RECITATION", "BLOCKLIST", "PROHIBITED_CONTENT", "SPII", "IMAGE_SAFETY").contains(finish)) throw new Failure("BLOCKED");
            throw new Failure("RESPONSE_INVALID");
        }
        JSONObject content = candidate.optJSONObject("content"); StringBuilder text = new StringBuilder();
        if (candidate.has("content") && content == null) throw new Failure("RESPONSE_INVALID");
        if (content != null) {
            JSONArray parts = content.optJSONArray("parts");
            if (content.has("parts") && parts == null) throw new Failure("RESPONSE_INVALID");
            if (parts != null) for (int i = 0; i < parts.length(); i++) {
                JSONObject part = parts.getJSONObject(i);
                if (!part.optBoolean("thought", false)) {
                    if (part.has("text") && !(part.get("text") instanceof String)) throw new Failure("RESPONSE_INVALID");
                    text.append(part.optString("text", ""));
                }
            }
        }
        if (text.toString().trim().isEmpty()) throw new Failure("EMPTY_RESPONSE");
        return new JSONObject().put("text", text.toString()).put("sources", new JSONArray()).put("truncated", finish.equals("MAX_TOKENS"));
    }
    static String finish(JSONObject data) {
        JSONArray candidates = data.optJSONArray("candidates");
        JSONObject first = candidates == null ? null : candidates.optJSONObject(0);
        String value = first == null ? "NONE" : first.optString("finishReason", "NONE");
        return FINISH_REASONS.contains(value) ? value : "OTHER";
    }
}
