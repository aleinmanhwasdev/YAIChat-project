package dev.genshinchat.personal;

import org.json.*;
import javax.net.ssl.HttpsURLConnection;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;

/** Official Gemini Developer REST API; a fixed HTTPS destination, never a user-controlled URL. */
final class GeminiClient {
    // Current official googleapis/js-genai quickstart, consulted 2026-11-12. See docs/PROVIDER.md.
    static final String MODEL = "gemini-3.8-flash";
    private static final String ENDPOINT = "https://generativelanguage.googleapis.com/v1/models/" + MODEL;
    private final CredentialVault vault;
    GeminiClient(CredentialVault vault) { this.vault = vault; }
    private JSONObject request(String method, JSONObject body) throws Exception {
        String key = vault.get();
        HttpsURLConnection connection = (HttpsURLConnection) new URL(ENDPOINT + (body == null ? "" : ":generateContent")).openConnection();
        try {
            connection.setConnectTimeout(15000); connection.setReadTimeout(60000); connection.setInstanceFollowRedirects(false);
            connection.setRequestMethod(method); connection.setRequestProperty("x-goog-api-key", key);
            connection.setRequestProperty("Accept", "application/json"); connection.setUseCaches(false);
            if (body != null) {
                byte[] bytes = body.toString().getBytes(StandardCharsets.UTF_8);
                connection.setDoOutput(true); connection.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                connection.setFixedLengthStreamingMode(bytes.length);
                try (OutputStream output = connection.getOutputStream()) { output.write(bytes); }
            }
            int status = connection.getResponseCode();
            // Provider error bodies may echo input or credentials. Never cross the JS bridge or log them.
            if (status != 200) {
                String code = GeminiProtocol.error(status);
                if ((status == 400 || status == 401 || status == 403) && connection.getErrorStream() != null) {
                    try (InputStream input = connection.getErrorStream()) {
                        code = GeminiProtocol.error(status, new String(PrivateJsonStore.readBounded(input, 65536), StandardCharsets.UTF_8));
                    } catch (IOException ignored) { /* Keep safe fallback. */ }
                }
                throw new GeminiProtocol.Failure(code);
            }
            try (InputStream input = connection.getInputStream()) {
                return new JSONObject(new String(PrivateJsonStore.readBounded(input, 2 * 1024 * 1024), StandardCharsets.UTF_8));
            }
        } catch (SocketTimeoutException error) { throw new GeminiProtocol.Failure("TIMEOUT"); }
        catch (UnknownHostException | ConnectException | NoRouteToHostException error) { throw new GeminiProtocol.Failure("OFFLINE"); }
        catch (IOException error) { throw new GeminiProtocol.Failure("OFFLINE"); }
        finally { connection.disconnect(); }
    }
    void check() throws Exception {
        JSONObject model = request("GET", null);
        JSONArray methods = model.optJSONArray("supportedGenerationMethods"); boolean supported = false;
        if (methods != null) for (int i = 0; i < methods.length(); i++) if (methods.getString(i).equals("generateContent")) supported = true;
        if (!supported) throw new GeminiProtocol.Failure("MODEL_UNAVAILABLE");
    }
    JSONObject generate(String system, JSONArray contents) throws Exception { return GeminiProtocol.response(request("POST", GeminiProtocol.request(system, contents))); }
}
