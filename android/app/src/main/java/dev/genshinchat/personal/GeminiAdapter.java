package dev.genshinchat.personal;

import java.io.InputStream;
import java.net.URLEncoder;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

final class GeminiAdapter implements RemoteProvider {
    private static final String ROOT = "https://generativelanguage.googleapis.com/v1beta/";
    @Override public ProviderId id() { return ProviderId.GEMINI; }

    @Override public JSONArray catalog(JsonWire wire) throws Exception {
        JSONArray models = new JSONArray();
        Set<String> ids = new HashSet<>();
        Set<String> pages = new HashSet<>();
        String token = "";
        do {
            if (!pages.add(token) || pages.size() > 20 || token.length() > 4096) throw new GeminiProtocol.Failure("SERVICE");
            JSONObject page = wire.get(new Request(ROOT + "models?pageSize=100" +
                (token.isEmpty() ? "" : "&pageToken=" + URLEncoder.encode(token, "UTF-8")), "x-goog-api-key", "", null, false));
            JSONArray entries = page.optJSONArray("models");
            if (entries != null) for (int i = 0; i < entries.length(); i++) {
                JSONObject model = entries.getJSONObject(i);
                String resource = model.optString("name");
                if (!resource.startsWith("models/")) continue;
                String id = resource.substring(7);
                // The language catalog includes non-chat image/audio endpoints with the same method.
                boolean text = id.matches("gemini-[0-9][A-Za-z0-9.]*-(?:flash(?:-lite)?|pro)(?:-preview(?:-[0-9-]+)?|-[0-9]+)?")
                    || id.matches("gemini-(?:flash(?:-lite)?|pro)-latest");
                if (!text || !RemoteProvider.contains(model.optJSONArray("supportedGenerationMethods"), "generateContent")
                        || !ids.add(id)) continue;
                String label = model.optString("displayName", id);
                if (label.trim().isEmpty() || label.length() > 200) label = id;
                models.put(RemoteProvider.model(id, label, model.optInt("inputTokenLimit", 0)));
            }
            token = page.optString("nextPageToken");
        } while (!token.isEmpty());
        return models;
    }

    @Override public Request generation(String model, String instructions, JSONArray turns) throws Exception {
        JSONArray contents = new JSONArray();
        for (int index = 0; index < turns.length(); index++) {
            JSONObject turn = turns.getJSONObject(index);
            contents.put(new JSONObject().put("role", "assistant".equals(turn.getString("role")) ? "model" : "user")
                .put("parts", new JSONArray().put(new JSONObject().put("text", turn.getString("text")))));
        }
        JSONObject body = new JSONObject().put("contents", contents)
            .put("systemInstruction", new JSONObject().put("parts", new JSONArray().put(new JSONObject().put("text", instructions))))
            .put("generationConfig", new JSONObject().put("maxOutputTokens", 2048));
        return new Request(ROOT + "models/" + RemoteProvider.modelId(model) + ":streamGenerateContent?alt=sse", "x-goog-api-key", "", body, true);
    }

    @Override public Answer stream(InputStream input, Delta delta) throws Exception {
        StreamEvents.Text text = new StreamEvents.Text();
        String[] finish = {""};
        boolean complete = StreamEvents.read(input, data -> {
            JSONObject event = new JSONObject(data);
            if (event.has("error")) throw new GeminiProtocol.Failure("SERVICE");
            JSONObject feedback = event.optJSONObject("promptFeedback");
            if (feedback != null && !feedback.optString("blockReason").isEmpty()) throw new GeminiProtocol.Failure("BLOCKED");
            JSONArray candidates = event.optJSONArray("candidates");
            JSONObject candidate = candidates == null ? null : candidates.optJSONObject(0);
            if (candidate == null) return false;
            JSONObject content = candidate.optJSONObject("content");
            JSONArray parts = content == null ? null : content.optJSONArray("parts");
            if (parts != null) for (int i = 0; i < parts.length(); i++) {
                JSONObject part = parts.getJSONObject(i);
                if (!part.optBoolean("thought")) text.append(part.optString("text"), delta);
            }
            finish[0] = candidate.optString("finishReason");
            return !finish[0].isEmpty() && !"FINISH_REASON_UNSPECIFIED".equals(finish[0]);
        });
        if (!complete) throw new GeminiProtocol.Failure("SERVICE");
        if (!"STOP".equals(finish[0]) && !"MAX_TOKENS".equals(finish[0])) throw new GeminiProtocol.Failure("BLOCKED");
        return text.finish("MAX_TOKENS".equals(finish[0]));
    }
}
