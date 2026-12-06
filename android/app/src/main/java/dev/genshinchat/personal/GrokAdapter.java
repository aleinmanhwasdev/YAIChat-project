package dev.genshinchat.personal;

import java.util.HashSet;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

final class GrokAdapter extends ResponsesAdapter {
    GrokAdapter() { super("https://api.x.ai/v1/"); }
    @Override public ProviderId id() { return ProviderId.GROK; }

    @Override public JSONArray catalog(JsonWire wire) throws Exception {
        JSONArray rows = wire.get(request("language-models", null)).getJSONArray("models");
        JSONArray result = new JSONArray();
        Set<String> ids = new HashSet<>();
        for (int index = 0; index < rows.length(); index++) {
            JSONObject entry = rows.getJSONObject(index);
            String id = entry.optString("id");
            if (!RemoteProvider.validModel(id) || !RemoteProvider.contains(entry.optJSONArray("input_modalities"), "text")
                    || !RemoteProvider.contains(entry.optJSONArray("output_modalities"), "text") || !ids.add(id)) continue;
            // Initial Responses compatibility is intentionally limited to the published Grok 4 chat family.
            if (id.matches("grok-4(?:\\.(?:20|3|5|6|7)|-0709|-[0-9]+-fast)?(?:-latest|-non-reasoning|-reasoning|-0309(?:-non-reasoning|-reasoning)?)?"))
                result.put(RemoteProvider.model(id, id, entry.optInt("context_length", 0)));
        }
        return result;
    }
}
