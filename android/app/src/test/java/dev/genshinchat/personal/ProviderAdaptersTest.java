package dev.genshinchat.personal;

import static org.junit.Assert.*;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;

public class ProviderAdaptersTest {
    private static JSONArray turns() throws Exception { return new JSONArray("""
        [{"role":"user","text":"Hola"},{"role":"assistant","text":"¡Hola!"},{"role":"user","text":"Otra idea"}]
        """); }

    private static ByteArrayInputStream stream(String source) {
        return new ByteArrayInputStream(source.getBytes(StandardCharsets.UTF_8));
    }

    @Test public void geminiPaginatesAndFiltersTheOfficialMetadata() throws Exception {
        List<RemoteProvider.Request> requests = new ArrayList<>();
        GeminiAdapter adapter = new GeminiAdapter();
        JSONArray models = adapter.catalog(request -> {
            requests.add(request);
            return requests.size() == 1 ? new JSONObject("""
                {"models":[{"name":"models/gemini-3.8-flash","supportedGenerationMethods":["generateContent"],"inputTokenLimit":10000},
                {"name":"models/gemini-3.8-flash-tts","supportedGenerationMethods":["generateContent"]}],"nextPageToken":"second page"}
                """) : new JSONObject("""
                {"models":[{"name":"models/gemini-3.8-flash","supportedGenerationMethods":["generateContent"]},
                {"name":"models/gemini-embedding-001","supportedGenerationMethods":["embedContent"]}]}
                """);
        });
        assertEquals(2, requests.size());
        assertTrue(requests.get(1).endpoint().endsWith("pageToken=second+page"));
        assertNull(requests.get(0).body());
        assertEquals("x-goog-api-key", requests.get(0).keyHeader());
        assertEquals(1, models.length());
        assertEquals("gemini-3.8-flash", models.getJSONObject(0).getString("id"));
        RemoteProvider.Request generation = adapter.generation("gemini-3.8-flash", "Identidad", turns());
        assertEquals("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:streamGenerateContent?alt=sse", generation.endpoint());
        assertEquals("model", generation.body().getJSONArray("contents").getJSONObject(1).getString("role"));
        assertTrue(generation.body().has("systemInstruction"));
        assertFalse(generation.body().has("tools"));
    }

    @Test public void grokFiltersTextPairsAndUsesItsOwnResponsesEndpoint() throws Exception {
        GrokAdapter adapter = new GrokAdapter();
        JSONArray models = adapter.catalog(request -> {
            assertEquals("https://api.x.ai/v1/language-models", request.endpoint());
            assertEquals("Bearer ", request.keyPrefix());
            assertNull(request.body());
            return new JSONObject("""
                {"models":[{"id":"grok-4.7","input_modalities":["text","image"],"output_modalities":["text"]},
                {"id":"grok-imagine-image","input_modalities":["text"],"output_modalities":["image"]},
                {"id":"grok-4.3","input_modalities":["audio"],"output_modalities":["text"]}]}
                """);
        });
        assertEquals(1, models.length());
        assertEquals("grok-4.7", models.getJSONObject(0).getString("id"));
        verifyResponses(adapter, "grok-4.7", "https://api.x.ai/v1/responses");
    }

    @Test public void openAiFiltersOutEmbeddingsAndUnknownModelsAndUsesItsOwnEndpoint() throws Exception {
        OpenAiAdapter adapter = new OpenAiAdapter();
        JSONArray models = adapter.catalog(request -> {
            assertEquals("https://api.openai.com/v1/models", request.endpoint());
            assertEquals("Authorization", request.keyHeader());
            assertNull(request.body());
            return new JSONObject("""
                {"data":[{"id":"gpt-6-luna"},{"id":"text-embedding-3-small"},{"id":"gpt-6.2-astra-law"},{"id":"not-a-published-text-model"}]}
                """);
        });
        assertEquals(1, models.length());
        assertEquals("gpt-6-luna", models.getJSONObject(0).getString("id"));
        verifyResponses(adapter, "gpt-6-luna", "https://api.openai.com/v1/responses");
    }

    private static void verifyResponses(RemoteProvider adapter, String model, String endpoint) throws Exception {
        RemoteProvider.Request request = adapter.generation(model, "Identidad", turns());
        assertEquals(endpoint, request.endpoint());
        assertTrue(request.stream());
        assertFalse(request.body().getBoolean("store"));
        assertFalse(request.body().has("previous_response_id"));
        assertFalse(request.body().has("tools"));
        assertEquals("assistant", request.body().getJSONArray("input").getJSONObject(1).getString("role"));
        assertEquals("Identidad", request.body().getString("instructions"));
    }

    @Test public void geminiSkipsThoughtAndEnforcesFinishReason() throws Exception {
        var adapter = new GeminiAdapter();
        List<String> deltas = new ArrayList<>();
        var answer = adapter.stream(stream("""
            data: {"candidates":[{"content":{"parts":[{"text":"Interno","thought":true},{"text":"¡Hola!"}]}}]}

            data: {"candidates":[{"finishReason":"MAX_TOKENS"}]}

            """), deltas::add);
        assertEquals(List.of("¡Hola!"), deltas);
        assertEquals("¡Hola!", answer.text());
        assertTrue(answer.truncated());
        assertThrows(GeminiProtocol.Failure.class, () -> adapter.stream(stream(""), text -> {}));
    }

    @Test public void responsesWaitForTerminalEventsAndDoNotExposeRawErrors() throws Exception {
        for (RemoteProvider adapter : List.of(new GrokAdapter(), new OpenAiAdapter())) {
            var success = adapter.stream(stream("""
                : heartbeat
                data: {"type":"response.output_text.delta",
                data: "delta":"Correcto"}

                data: {"type":"response.completed"}

                """), text -> {});
            assertEquals("Correcto", success.text());
            var error = assertThrows(GeminiProtocol.Failure.class, () -> adapter.stream(stream("""
                data: {"type":"error","code":"rate_limit_exceeded","message":"provider private diagnostics"}

                """), text -> {}));
            assertEquals("QUOTA", error.code);
            assertThrows(GeminiProtocol.Failure.class, () -> adapter.stream(stream("""
                data: {"type":"response.output_text.delta","delta":"partial"}

                """), text -> {}));
        }
    }

    @Test public void cancellationBeforeConnectIsSafe() {
        ProviderTransport.Cancellation cancellation = new ProviderTransport.Cancellation();
        cancellation.cancel();
        var error = assertThrows(GeminiProtocol.Failure.class, () -> cancellation.attach(null));
        assertEquals("CANCELLED", error.code);
    }
}
