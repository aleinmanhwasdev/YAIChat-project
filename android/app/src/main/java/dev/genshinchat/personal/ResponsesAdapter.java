package dev.genshinchat.personal;

import java.io.InputStream;
import org.json.JSONArray;
import org.json.JSONObject;

/** Shared wire pieces for the two Responses contracts. Catalogs remain provider-specific. */
abstract class ResponsesAdapter implements RemoteProvider {
    private final String root;
    ResponsesAdapter(String root) { this.root = root; }

    Request request(String route, JSONObject data) {
        return new Request(root + route, "Authorization", "Bearer ", data, data != null);
    }

    @Override public Request generation(String model, String instructions, JSONArray turns) throws Exception {
        JSONArray input = new JSONArray();
        for (int index = 0; index < turns.length(); index++) {
            JSONObject turn = turns.getJSONObject(index);
            input.put(new JSONObject().put("role", turn.getString("role")).put("content", turn.getString("text")));
        }
        return request("responses", new JSONObject().put("model", RemoteProvider.modelId(model))
            .put("instructions", instructions).put("input", input).put("stream", true).put("store", false).put("max_output_tokens", 2048));
    }

    @Override public Answer stream(InputStream input, Delta delta) throws Exception {
        StreamEvents.Text text = new StreamEvents.Text();
        boolean[] truncated = {false};
        boolean complete = StreamEvents.read(input, data -> {
            if ("[DONE]".equals(data)) throw new GeminiProtocol.Failure("SERVICE");
            JSONObject event = new JSONObject(data);
            String type = event.optString("type");
            if ("response.output_text.delta".equals(type)) text.append(event.getString("delta"), delta);
            if ("error".equals(type) || "response.failed".equals(type)) {
                JSONObject response = event.optJSONObject("response");
                JSONObject error = response != null ? response.optJSONObject("error") : event;
                throw new GeminiProtocol.Failure(ProviderTransport.serviceCode(error == null ? "" : error.optString("code")));
            }
            if ("response.incomplete".equals(type)) {
                JSONObject response = event.optJSONObject("response");
                JSONObject detail = response == null ? null : response.optJSONObject("incomplete_details");
                String reason = detail == null ? "" : detail.optString("reason");
                if (!"max_output_tokens".equals(reason))
                    throw new GeminiProtocol.Failure("content_filter".equals(reason) ? "BLOCKED" : "SERVICE");
                truncated[0] = true;
                return true;
            }
            return "response.completed".equals(type);
        });
        if (!complete) throw new GeminiProtocol.Failure("SERVICE");
        return text.finish(truncated[0]);
    }
}
