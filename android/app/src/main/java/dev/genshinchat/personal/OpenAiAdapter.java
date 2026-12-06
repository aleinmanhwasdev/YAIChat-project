package dev.genshinchat.personal;

import java.util.HashSet;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

final class OpenAiAdapter extends ResponsesAdapter {
    OpenAiAdapter() { super("https://api.openai.com/v1/"); }
    @Override public ProviderId id() { return ProviderId.OPENAI; }

    @Override public JSONArray catalog(JsonWire wire) throws Exception {
        JSONArray rows = wire.get(request("models", null)).getJSONArray("data");
        JSONArray result = new JSONArray();
        Set<String> ids = new HashSet<>();
        for (int index = 0; index < rows.length(); index++) {
            JSONObject entry = rows.getJSONObject(index);
            String id = entry.optString("id");
            // OpenAI's list lacks input/output modalities. Only published text Responses families are selectable.
            if (id.matches("gpt-(?:6(?:-astra|-sol|-luna|\\.1-(?:sol|terra)|\\.2-(?:astra|sol))|5(?:\\.4(?:-mini|-nano)?|\\.5|\\.6-(?:sol|terra|luna)))(?:-[0-9]{4}-[0-9]{2}-[0-9]{2})?")
                    && ids.add(id)) result.put(RemoteProvider.model(id, id, 0));
        }
        return result;
    }
}
