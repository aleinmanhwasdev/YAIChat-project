package dev.genshinchat.personal;

import org.json.*;
import java.io.IOException;

/** Only FakeConnection from SecurityHarness is reachable. No Android or live Google requests. */
final class DiagnosticHarness {
    static void check(boolean value, String label) { SecurityHarness.check(value, "diagnostic: " + label); }
    static class Store implements DiagnosticSession.Store {
        String value; boolean fail;
        public String read() { return value; }
        public void write(String data) throws Exception { if (fail) throw new IOException("fictitious-private-detail"); value = data; }
    }
    static final class Clock implements DiagnosticSession.Clock {
        long time = 1000; int boot = 1;
        public long elapsed() { return time; }
        public int boot() { return boot; }
    }
    interface Action { void run() throws Exception; }
    static void rejects(Action action, String code) throws Exception {
        int opens = SecurityHarness.opens;
        try { action.run(); throw new AssertionError("unexpected success " + code); }
        catch (GeminiProtocol.Failure error) { check(error.code.equals(code), "reject " + code); }
        check(opens == SecurityHarness.opens, "rejected action does not open HTTPS " + code);
    }
    static void metadataFailure(GeminiClient client, String code, Integer http, String stage) throws Exception {
        int before = SecurityHarness.opens;
        try { client.generate("static fixture", SecurityHarness.contents()); throw new AssertionError("expected failure"); }
        catch (GeminiProtocol.Failure failure) {
            check(failure.code.equals(code) && java.util.Objects.equals(http, failure.httpStatus) && stage.equals(failure.stage), "actual HTTP and stage for " + code);
            check(failure.getMessage().equals(code) && failure.getCause() == null, "no raw body or cause for " + code);
        }
        check(SecurityHarness.opens == before + 1, "one attempt for " + code);
    }
    static void run(GeminiClient client) throws Exception {
        CredentialVault.readFailure = new IOException("fictitious-private-keystore-detail");
        int noStorageOpens = SecurityHarness.opens;
        try { client.generate("fixture", SecurityHarness.contents()); throw new AssertionError(); }
        catch (GeminiProtocol.Failure error) { check(error.code.equals("STORAGE") && error.stage.equals("AUTH") && error.httpStatus == null && noStorageOpens == SecurityHarness.opens, "credential storage failure is not a network failure and makes no connection"); }
        CredentialVault.readFailure = null;
        try { client.generate("fixture", new JSONArray().put(new JSONObject())); throw new AssertionError(); }
        catch (GeminiProtocol.Failure error) { check(error.code.equals("REQUEST_INVALID") && noStorageOpens == SecurityHarness.opens, "invalid local payload is classified before network"); }
        SecurityHarness.status = 200; SecurityHarness.response = "{\"supportedGenerationMethods\":[\"generateContent\"]}";
        int before = SecurityHarness.opens;
        client.check();
        check(SecurityHarness.opens == before + 1 && SecurityHarness.last.getRequestMethod().equals("GET") && SecurityHarness.last.body.size() == 0, "model check is one GET without generation");
        SecurityHarness.status = 503; SecurityHarness.response = "fictitious-private-error-body";
        metadataFailure(client, "SERVICE_UNAVAILABLE", 503, "HTTP");
        SecurityHarness.status = 504; metadataFailure(client, "SERVER_TIMEOUT", 504, "HTTP");
        SecurityHarness.status = 500; metadataFailure(client, "SERVICE_INTERNAL", 500, "HTTP");
        SecurityHarness.status = 200;
        for (String[] fixture : new String[][]{{"connect", "CONNECT_TIMEOUT", "CONNECT"}, {"write", "WRITE_TIMEOUT", "WRITE"}, {"dns", "DNS_ERROR", "CONNECT"}, {"tls", "TLS_ERROR", "CONNECT"}, {"network", "NETWORK_ERROR", "CONNECT"}, {"body", "READ_TIMEOUT", "READ"}}) {
            SecurityHarness.fault = fixture[0]; metadataFailure(client, fixture[1], fixture[0].equals("body") ? 200 : null, fixture[2]);
        }
        SecurityHarness.fault = ""; SecurityHarness.timeout = true;
        metadataFailure(client, "READ_TIMEOUT", null, "READ"); SecurityHarness.timeout = false;
        SecurityHarness.response = "not-json-sensitive-fixture"; metadataFailure(client, "JSON_INVALID", 200, "JSON");
        SecurityHarness.response = ""; metadataFailure(client, "EMPTY_RESPONSE", 200, "JSON");
        SecurityHarness.response = "{}"; metadataFailure(client, "EMPTY_RESPONSE", 200, "RESPONSE");
        SecurityHarness.response = "{\"promptFeedback\":{\"blockReason\":\"SAFETY\"}}"; metadataFailure(client, "BLOCKED", 200, "RESPONSE");
        SecurityHarness.response = "{\"candidates\":[{\"finishReason\":\"MAX_TOKENS\",\"content\":{\"parts\":[{\"thought\":true,\"text\":\"fictitious-private-thought\"}]}}]}";
        try { client.generate("fixture", SecurityHarness.contents()); throw new AssertionError(); }
        catch (GeminiProtocol.Failure error) { check(error.code.equals("EMPTY_RESPONSE") && error.finish.equals("MAX_TOKENS"), "thought-only truncation remains distinguishable from blocking"); }

        Store store = new Store(); Clock clock = new Clock(); DiagnosticSession session = new DiagnosticSession(store, clock);
        before = SecurityHarness.opens; session.status(); session.start(); session.status();
        check(before == SecurityHarness.opens, "status/start never open HTTPS");
        rejects(session::beginNormal, "DIAGNOSTIC_ACTIVE");
        rejects(() -> session.run("minimal", null, client), "DIAGNOSTIC_ORDER");
        SecurityHarness.response = "{\"supportedGenerationMethods\":[\"generateContent\"]}";
        session.run("model", null, client);
        check(session.status().getInt("attempts") == 1 && session.report().contains("METADATA_OK") && !session.report().contains("TEXT_OK"), "GET success does not claim POST success");
        rejects(() -> session.run("model", null, client), "DIAGNOSTIC_ORDER");
        clock.time += 59999; rejects(() -> session.run("minimal", null, client), "DIAGNOSTIC_COOLDOWN");
        DiagnosticSession recovered = new DiagnosticSession(store, clock);
        check(recovered.status().getInt("attempts") == 1 && recovered.waitMs() == 1, "budget and monotonic cooldown survive process recreation");
        clock.time++; SecurityHarness.status = 200;
        SecurityHarness.response = "{\"candidates\":[{\"finishReason\":\"STOP\",\"content\":{\"parts\":[{\"text\":\"fictitious-private-valid-not-OK\"}]}}]}";
        recovered.run("minimal", null, client);
        JSONObject payload = new JSONObject(SecurityHarness.last.body.toString(java.nio.charset.StandardCharsets.UTF_8));
        check(!payload.has("systemInstruction") && payload.getJSONObject("generationConfig").getInt("maxOutputTokens") == 1024 && !payload.has("tools"), "minimal POST omits persona/tools and has bounded output");
        check(payload.getJSONObject("generationConfig").getJSONObject("thinkingConfig").getString("thinkingLevel").equals("LOW"), "both diagnostic POSTs use the documented LOW level");
        check(!recovered.status().getJSONArray("results").getJSONObject(1).getBoolean("expectedOK"), "valid text does not need to match OK exactly");
        check(payload.getJSONArray("contents").getJSONObject(0).getJSONArray("parts").getJSONObject(0).getString("text").equals("Responde únicamente con la palabra OK"), "minimal POST uses only fixed fictitious prompt");
        clock.time += 60000; SecurityHarness.status = 503;
        SecurityHarness.response = "fictitious-private-error-body";
        DiagnosticSession eligible = new DiagnosticSession(store, clock);
        SecurityHarness.duringRequest = () -> {
            try { rejects(eligible::finish, "BUSY"); rejects(eligible::start, "BUSY"); }
            catch (Exception error) { throw new AssertionError(error); }
        };
        eligible.run("varesa", "STATIC_PERSONALITY_FIXTURE", client);
        payload = new JSONObject(SecurityHarness.last.body.toString(java.nio.charset.StandardCharsets.UTF_8));
        check(payload.getJSONObject("systemInstruction").toString().contains("STATIC_PERSONALITY_FIXTURE") && payload.getJSONArray("contents").length() == 1 && payload.getJSONArray("contents").toString().contains("Hola, Varesa. ¿Cómo estás?"), "Varesa gets static persona and one fixed turn, no history");
        rejects(() -> eligible.run("varesa", "fixture", client), "DIAGNOSTIC_LIMIT");
        String report = eligible.report();
        check(report.contains("gemini-4-hydrogen") && report.contains("Razonamiento: LOW"), "report names the actual model and thinking setting");
        check(report.contains("HTTP: 503") && report.contains("SERVICE_UNAVAILABLE") && report.contains("3/3"), "report retains actual HTTP failure and strict counter");
        for (String forbidden : new String[]{"fictitious-private", "STATIC_PERSONALITY", "x-goog-api-key", "Responde únicamente", "Hola, Varesa", "fictitious-restored-credential"}) check(!report.contains(forbidden) && !store.value.contains(forbidden), "report/store exclude " + forbidden);
        eligible.finish(); eligible.beginNormal();
        rejects(eligible::start, "BUSY"); eligible.endNormal(); eligible.start();
        rejects(() -> eligible.run("model", null, client), "DIAGNOSTIC_COOLDOWN");
        clock.boot++; clock.time = 1; DiagnosticSession rebooted = new DiagnosticSession(store, clock);
        check(rebooted.waitMs() == 60000, "reboot conservatively waits 60 seconds");
        clock.time += 60000; SecurityHarness.status = 200; SecurityHarness.response = "{\"supportedGenerationMethods\":[\"generateContent\"]}";
        store.fail = true; before = SecurityHarness.opens;
        try { rebooted.run("model", null, client); throw new AssertionError(); } catch (IOException expected) { check(before == SecurityHarness.opens, "reservation storage failure prevents HTTP"); }
        store.fail = false;
        // A failure while saving a result cannot replenish its durable reservation.
        Store interrupted = new Store() {
            int writes;
            @Override public void write(String value) throws Exception { if (++writes == 3) throw new IOException("fixture"); super.write(value); }
        };
        DiagnosticSession failedSave = new DiagnosticSession(interrupted, clock); failedSave.start();
        SecurityHarness.response = "{\"supportedGenerationMethods\":[\"generateContent\"]}";
        failedSave.run("model", null, client);
        check(failedSave.status().getBoolean("storageWarning"), "completion storage failure is visible");
        DiagnosticSession afterCrash = new DiagnosticSession(interrupted, clock);
        check(afterCrash.status().getInt("attempts") == 1 && afterCrash.report().contains("INTERRUPTED"), "crash retains consumed slot without automatic replay");
        String tampered = interrupted.value.replace("RUNNING", "fictitious-private-body"); interrupted.value = tampered;
        try { new DiagnosticSession(interrupted, clock); throw new AssertionError(); } catch (GeminiProtocol.Failure expected) { check(expected.code.equals("STORAGE"), "untrusted stored strings fail closed before report"); }
        // A failed/empty/interrupted minimal POST must never authorize Varesa, even after recreation.
        for (String outcome : new String[]{"http503", "timeout", "empty", "thought-only", "invalid-json", "interrupted"}) {
            SecurityHarness.status = 200; SecurityHarness.timeout = false; SecurityHarness.fault = "";
            SecurityHarness.response = "{\"supportedGenerationMethods\":[\"generateContent\"]}";
            Store gatedStore = new Store(); Clock gatedClock = new Clock();
            DiagnosticSession gated = new DiagnosticSession(gatedStore, gatedClock); gated.start(); gated.run("model", null, client);
            gatedClock.time += 60000;
            if (outcome.equals("http503")) SecurityHarness.status = 503;
            if (outcome.equals("timeout")) SecurityHarness.timeout = true;
            SecurityHarness.response = outcome.equals("invalid-json") ? "not-json-private" : outcome.equals("thought-only")
                ? "{\"candidates\":[{\"finishReason\":\"MAX_TOKENS\",\"content\":{\"parts\":[{\"thought\":true,\"text\":\"PRIVATE_THOUGHT\"}]}}]}" : "{}";
            gated.run("minimal", null, client);
            if (outcome.equals("interrupted")) gatedStore.value = gatedStore.value.replace("EMPTY_RESPONSE", "RUNNING");
            SecurityHarness.timeout = false; gatedClock.time += 60000;
            DiagnosticSession restored = new DiagnosticSession(gatedStore, gatedClock);
            rejects(() -> restored.run("varesa", "STATIC_PERSONALITY_FIXTURE", client), "DIAGNOSTIC_PREREQUISITE");
            check(restored.status().getInt("attempts") == 2, "blocked Varesa does not consume another slot after " + outcome);
            check(restored.report().contains("No se envió la tercera prueba") && !restored.report().contains("PRIVATE_THOUGHT"), "report records the omitted third request without content after " + outcome);
        }
        SecurityHarness.status = 200; SecurityHarness.fault = ""; SecurityHarness.timeout = false; SecurityHarness.duringRequest = null;
    }
}
