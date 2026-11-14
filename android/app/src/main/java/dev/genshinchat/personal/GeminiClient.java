package dev.genshinchat.personal;

import org.json.*;
import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLException;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;

/** One fixed official destination, one HTTP attempt, no redirects or retries. */
final class GeminiClient {
    static final String MODEL = "gemini-4-hydrogen";
    static final String API_VERSION = "v1";
    static final int CONNECT_TIMEOUT_MS = 15000, READ_TIMEOUT_MS = 60000;
    private static final String ENDPOINT = "https://generativelanguage.googleapis.com/" + API_VERSION + "/models/" + MODEL;
    private final CredentialVault vault;
    GeminiClient(CredentialVault vault) { this.vault = vault; }

    static final class Result {
        final JSONObject value;
        final int status;
        final long duration;
        String finish = "NONE";
        Result(JSONObject value, int status, long duration) { this.value = value; this.status = status; this.duration = duration; }
    }
    private static long elapsed(long start) { return Math.max(0, (System.nanoTime() - start) / 1000000); }
    private Result request(String method, JSONObject body) throws Exception {
        long start = System.nanoTime(); String stage = "AUTH"; Integer status = null;
        HttpsURLConnection connection = null;
        try {
            String key;
            try { key = vault.get(); }
            catch (GeminiProtocol.Failure error) { throw error; }
            catch (Exception error) { throw new GeminiProtocol.Failure("STORAGE"); }
            connection = (HttpsURLConnection) new URL(ENDPOINT + (body == null ? "" : ":generateContent")).openConnection();
            connection.setConnectTimeout(CONNECT_TIMEOUT_MS); connection.setReadTimeout(READ_TIMEOUT_MS);
            connection.setInstanceFollowRedirects(false); connection.setRequestMethod(method);
            connection.setRequestProperty("x-goog-api-key", key);
            connection.setRequestProperty("Accept", "application/json"); connection.setUseCaches(false);
            byte[] bytes = body == null ? null : body.toString().getBytes(StandardCharsets.UTF_8);
            if (bytes != null) {
                connection.setDoOutput(true); connection.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                connection.setFixedLengthStreamingMode(bytes.length);
            }
            stage = "CONNECT"; connection.connect();
            if (bytes != null) {
                stage = "WRITE";
                try (OutputStream output = connection.getOutputStream()) { output.write(bytes); }
            }
            stage = "READ";
            int received = connection.getResponseCode();
            if (received < 100 || received > 599) throw new GeminiProtocol.Failure("RESPONSE_INVALID");
            status = received;
            if (status != 200) {
                stage = "HTTP"; String code = GeminiProtocol.error(status);
                // Only closed credential reasons are read; raw error bodies never leave native code.
                if (status == 400 || status == 401 || status == 403) {
                    InputStream error = connection.getErrorStream();
                    if (error != null) try (InputStream input = error) {
                        code = GeminiProtocol.error(status, new String(PrivateJsonStore.readBounded(input, 65536), StandardCharsets.UTF_8));
                    } catch (IOException ignored) { /* Preserve the HTTP failure if its body fails. */ }
                }
                throw new GeminiProtocol.Failure(code);
            }
            String text;
            try (InputStream input = connection.getInputStream()) {
                text = new String(PrivateJsonStore.readBounded(input, 2 * 1024 * 1024), StandardCharsets.UTF_8);
            }
            stage = "JSON";
            if (text.trim().isEmpty()) throw new GeminiProtocol.Failure("EMPTY_RESPONSE");
            return new Result(new JSONObject(text), status, elapsed(start));
        } catch (GeminiProtocol.Failure error) { throw error.at(status, stage, elapsed(start)); }
        catch (SocketTimeoutException error) {
            throw new GeminiProtocol.Failure(stage.equals("CONNECT") ? "CONNECT_TIMEOUT" : stage.equals("WRITE") ? "WRITE_TIMEOUT" : "READ_TIMEOUT").at(status, stage, elapsed(start));
        } catch (UnknownHostException error) { throw new GeminiProtocol.Failure("DNS_ERROR").at(status, stage, elapsed(start)); }
        catch (SSLException error) { throw new GeminiProtocol.Failure("TLS_ERROR").at(status, stage, elapsed(start)); }
        catch (JSONException error) { throw new GeminiProtocol.Failure("JSON_INVALID").at(status, stage, elapsed(start)); }
        catch (IOException error) { throw new GeminiProtocol.Failure("SIZE_LIMIT".equals(error.getMessage()) ? "RESPONSE_INVALID" : "NETWORK_ERROR").at(status, stage, elapsed(start)); }
        catch (Exception error) { throw new GeminiProtocol.Failure("SERVICE").at(status, stage, elapsed(start)); }
        finally { if (connection != null) try { connection.disconnect(); } catch (Exception ignored) { /* Preserve the recorded outcome. */ } }
    }
    Result checkDetailed() throws Exception {
        Result result = request("GET", null);
        JSONArray methods = result.value.optJSONArray("supportedGenerationMethods"); boolean supported = false;
        if (methods != null) for (int i = 0; i < methods.length(); i++) if ("generateContent".equals(methods.optString(i))) supported = true;
        if (!supported) throw new GeminiProtocol.Failure("MODEL_UNAVAILABLE").at(result.status, "MODEL", result.duration);
        return result;
    }
    Result generateDetailed(String system, JSONArray contents, int tokens) throws Exception {
        JSONObject body;
        try { body = GeminiProtocol.request(system, contents, tokens); }
        catch (GeminiProtocol.Failure error) { throw error; }
        catch (Exception error) { throw new GeminiProtocol.Failure("REQUEST_INVALID"); }
        Result result = request("POST", body);
        result.finish = GeminiProtocol.finish(result.value);
        try { return parsed(result); }
        catch (GeminiProtocol.Failure error) { error.finish = result.finish; throw error.at(result.status, "RESPONSE", result.duration); }
        catch (JSONException error) { throw new GeminiProtocol.Failure("RESPONSE_INVALID").at(result.status, "RESPONSE", result.duration); }
    }
    private Result parsed(Result response) throws Exception {
        Result result = new Result(GeminiProtocol.response(response.value), response.status, response.duration);
        result.finish = response.finish; return result;
    }
    void check() throws Exception { checkDetailed(); }
    JSONObject generate(String system, JSONArray contents) throws Exception {
        if (system == null) throw new GeminiProtocol.Failure("REQUEST_INVALID");
        return generateDetailed(system, contents, 8192).value;
    }
}
