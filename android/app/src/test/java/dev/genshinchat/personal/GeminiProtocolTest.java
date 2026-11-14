package dev.genshinchat.personal;

import org.junit.Test;
import org.json.*;
import static org.junit.Assert.*;

public class GeminiProtocolTest {
    @Test public void minimalDiagnosticOmitsPersonaAndOptionalFeatures() throws Exception {
        JSONObject request = GeminiProtocol.request(null, turn("user", "Responde únicamente con la palabra OK"), 1024);
        assertFalse(request.has("systemInstruction")); assertFalse(request.has("tools"));
        assertEquals(1024, request.getJSONObject("generationConfig").getInt("maxOutputTokens"));
        JSONObject config = request.getJSONObject("generationConfig");
        assertEquals(2, config.length());
        assertEquals("LOW", config.getJSONObject("thinkingConfig").getString("thinkingLevel"));
        assertEquals(1, config.getJSONObject("thinkingConfig").length());
        assertEquals(8192, GeminiProtocol.request("fixture", turn("user", "fixture")).getJSONObject("generationConfig").getInt("maxOutputTokens"));
    }
    @Test public void hydrogenTextExcludesThoughtsSignaturesAndUsageMetadata() throws Exception {
        JSONObject data = new JSONObject("{\"modelVersion\":\"gemini-4-hydrogen\",\"usageMetadata\":{\"thoughtsTokenCount\":12},\"candidates\":[{\"finishReason\":\"STOP\",\"content\":{\"role\":\"model\",\"parts\":[{\"thought\":true,\"text\":\"PRIVATE_THOUGHT\"},{\"text\":\"¡Hola!\",\"thoughtSignature\":\"PRIVATE_SIGNATURE\"}]}}]}");
        JSONObject parsed = GeminiProtocol.response(data);
        assertEquals("¡Hola!", parsed.getString("text"));
        assertFalse(parsed.toString().contains("PRIVATE_"));
        assertFalse(parsed.has("usageMetadata"));
    }
    @Test public void preservesClosedHydrogenFinishReasonsWithoutContinuingRequests() throws Exception {
        for (String finish : new String[]{"CONTINUATION", "MISSING_THOUGHT_SIGNATURE", "MALFORMED_FUNCTION_CALL", "UNEXPECTED_TOOL_CALL", "MALFORMED_RESPONSE"}) {
            JSONObject data = new JSONObject().put("candidates", new JSONArray().put(new JSONObject().put("finishReason", finish)));
            assertEquals(finish, GeminiProtocol.finish(data));
            try { GeminiProtocol.response(data); fail(); }
            catch (GeminiProtocol.Failure error) { assertEquals("RESPONSE_INVALID", error.code); }
        }
        assertEquals("OTHER", GeminiProtocol.finish(new JSONObject("{\"candidates\":[{\"finishReason\":\"PRIVATE_UNTRUSTED\"}]}")));
    }
    @Test public void diagnosticBudgetRejectsInvalidBoundsAndKeepsVaresaSystemSeparate() throws Exception {
        for (int tokens : new int[]{0, -1, 8193}) {
            try { GeminiProtocol.request(null, turn("user", "fixture"), tokens); fail(); }
            catch (GeminiProtocol.Failure error) { assertEquals("REQUEST_INVALID", error.code); }
        }
        JSONObject request = GeminiProtocol.request("STATIC_VARESA_FIXTURE", turn("user", "Hola, Varesa. ¿Cómo estás?"), 1024);
        assertTrue(request.getJSONObject("systemInstruction").toString().contains("STATIC_VARESA_FIXTURE"));
        assertFalse(request.getJSONArray("contents").toString().contains("STATIC_VARESA_FIXTURE"));
        assertFalse(request.toString().contains("temperature"));
        assertFalse(request.toString().contains("thinkingBudget"));
        assertFalse(request.has("tools"));
    }
    @Test public void distinguishesMissingTextBlockingAndUnknownSchema() throws Exception {
        for (String[] fixture : new String[][]{
            {"{\"candidates\":[{\"finishReason\":\"STOP\",\"content\":{\"parts\":[]}}]}", "EMPTY_RESPONSE"},
            {"{\"candidates\":[{\"finishReason\":\"OTHER\"}]}", "RESPONSE_INVALID"},
            {"{\"candidates\":[{\"finishReason\":\"STOP\",\"content\":{\"parts\":[{\"text\":42}]}}]}", "RESPONSE_INVALID"},
            {"{\"candidates\":[{\"finishReason\":\"MAX_TOKENS\",\"content\":{\"parts\":[{\"thought\":true,\"text\":\"private fixture\"}]}}]}", "EMPTY_RESPONSE"}
        }) {
            try { GeminiProtocol.response(new JSONObject(fixture[0])); fail(); }
            catch (GeminiProtocol.Failure error) { assertEquals(fixture[1], error.code); }
        }
    }
    private JSONArray turn(String role, String text) throws Exception {
        return new JSONArray().put(new JSONObject().put("role",role).put("parts",new JSONArray().put(new JSONObject().put("text",text))));
    }
    @Test public void buildsOfficialRestRequestWithoutSearchOrKeys() throws Exception {
        JSONObject request = GeminiProtocol.request("Instrucciones de prueba",turn("user","Mensaje de prueba"));
        assertTrue(request.has("systemInstruction")); assertEquals(1,request.getJSONArray("contents").length());
        assertEquals("Instrucciones de prueba",request.getJSONObject("systemInstruction").getJSONArray("parts").getJSONObject(0).getString("text"));
        assertEquals("user",request.getJSONArray("contents").getJSONObject(0).getString("role"));
        assertEquals("Mensaje de prueba",request.getJSONArray("contents").getJSONObject(0).getJSONArray("parts").getJSONObject(0).getString("text"));
        assertFalse(request.getJSONArray("contents").toString().contains("Instrucciones de prueba"));
        assertFalse(request.has("tools")); assertFalse(request.toString().contains("key"));
    }
    @Test public void buildsIndependentSystemAndContentFieldsForEachRequest() throws Exception {
        JSONObject first = GeminiProtocol.request("PERSONAJE Varesa; MODO PERSONAJE; nombre Aster",turn("user","Historia privada A"));
        JSONObject second = GeminiProtocol.request("PERSONAJE Raiden: Ei; MODO GENERAL; nombre Nebula",turn("user","Pregunta nueva B"));
        assertTrue(first.getJSONObject("systemInstruction").toString().contains("Varesa"));
        assertTrue(second.getJSONObject("systemInstruction").toString().contains("Ei"));
        assertFalse(second.toString().contains("Historia privada A")); assertFalse(second.toString().contains("Varesa"));
        assertEquals("Pregunta nueva B",second.getJSONArray("contents").getJSONObject(0).getJSONArray("parts").getJSONObject(0).getString("text"));
    }
    @Test public void rejectsOrphanedModelAndOversizedContext() throws Exception {
        try { GeminiProtocol.request("Prueba",turn("model","Respuesta")); fail(); } catch (GeminiProtocol.Failure e) { assertEquals("REQUEST_INVALID",e.code); }
        try { GeminiProtocol.request("Prueba",turn("user",new String(new char[24001]).replace('\0','x'))); fail(); } catch (GeminiProtocol.Failure e) { assertEquals("REQUEST_INVALID",e.code); }
    }
    @Test public void parsesTextWithoutExposingThoughtParts() throws Exception {
        JSONObject response = new JSONObject("{\"candidates\":[{\"finishReason\":\"STOP\",\"content\":{\"parts\":[{\"thought\":true,\"text\":\"omitido\"},{\"text\":\"**Respuesta**\"}]}}]}");
        JSONObject parsed = GeminiProtocol.response(response);
        assertEquals("**Respuesta**",parsed.getString("text")); assertFalse(parsed.getBoolean("truncated")); assertEquals(0,parsed.getJSONArray("sources").length());
    }
    @Test public void identifiesTruncatedResponse() throws Exception {
        JSONObject data = new JSONObject("{\"candidates\":[{\"finishReason\":\"MAX_TOKENS\",\"content\":{\"parts\":[{\"text\":\"Parcial\"}]}}]}");
        assertTrue(GeminiProtocol.response(data).getBoolean("truncated"));
    }
    @Test public void emptyOrBlockedOutputIsNotAFakeReply() throws Exception {
        for (String data : new String[]{"{}", "{\"promptFeedback\":{\"blockReason\":\"SAFETY\"}}", "{\"candidates\":[{\"finishReason\":\"SAFETY\"}]}"}) {
            try { GeminiProtocol.response(new JSONObject(data)); fail(); } catch (GeminiProtocol.Failure e) { assertEquals(data.equals("{}") ? "EMPTY_RESPONSE" : "BLOCKED",e.code); }
        }
    }
    @Test public void mapsErrorsWithoutProviderErrorBodies() {
        assertEquals("REQUEST_INVALID",GeminiProtocol.error(400)); assertEquals("PERMISSION_DENIED",GeminiProtocol.error(403));
        assertEquals("QUOTA",GeminiProtocol.error(429)); assertEquals("MODEL_UNAVAILABLE",GeminiProtocol.error(404));
        assertEquals("SERVER_TIMEOUT",GeminiProtocol.error(504)); assertEquals("SERVICE_UNAVAILABLE",GeminiProtocol.error(503));
    }
    @Test public void recognizesInvalidKeyWithoutReturningRawError() {
        assertEquals("INVALID_KEY", GeminiProtocol.error(400,"{\"error\":{\"details\":[{\"reason\":\"API_KEY_INVALID\"}]}}"));
        assertEquals("REQUEST_INVALID", GeminiProtocol.error(400,"not-json"));
    }
    @Test public void distinguishesGoogleCredentialRejectionFromInsufficientPermissions() {
        assertEquals("INVALID_KEY", GeminiProtocol.error(401));
        assertEquals("INVALID_KEY", GeminiProtocol.error(403,"{\"error\":{\"message\":\"fictitious-sensitive-body\",\"details\":[{\"reason\":\"API_KEY_INVALID\"}]}}"));
        assertEquals("INVALID_KEY", GeminiProtocol.error(400,"{\"error\":{\"details\":[{\"reason\":\"API_KEY_EXPIRED\"}]}}"));
        assertEquals("PERMISSION_DENIED", GeminiProtocol.error(403,"{\"error\":{\"message\":\"fictitious-sensitive-body\",\"details\":[{\"reason\":\"API_KEY_SERVICE_BLOCKED\"}]}}"));
        assertEquals("PERMISSION_DENIED", GeminiProtocol.error(403,"unparseable-fictitious-sensitive-body"));
    }
}
