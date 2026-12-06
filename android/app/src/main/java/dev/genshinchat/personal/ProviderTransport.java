package dev.genshinchat.personal;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

final class ProviderTransport {
    @FunctionalInterface interface Response<T> { T read(InputStream data) throws Exception; }

    static final class Cancellation {
        private boolean cancelled;
        private HttpsURLConnection active;

        synchronized void attach(HttpsURLConnection connection) throws Exception {
            if (cancelled) throw new GeminiProtocol.Failure("CANCELLED");
            active = connection;
        }

        synchronized void clear() { active = null; }
        synchronized boolean cancelled() { return cancelled; }
        synchronized void cancel() {
            cancelled = true;
            if (active != null) active.disconnect();
        }
    }

    static JSONObject catalog(RemoteProvider.Request request, byte[] key, Cancellation cancellation) throws Exception {
        return execute(request, key, cancellation, stream ->
            new JSONObject(new String(PrivateJsonStore.readBounded(stream, 2097152), StandardCharsets.UTF_8)));
    }

    static <T> T execute(RemoteProvider.Request request, byte[] key, Cancellation cancellation, Response<T> response) throws Exception {
        HttpsURLConnection connection = (HttpsURLConnection) new URL(request.endpoint()).openConnection();
        try {
            cancellation.attach(connection);
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(60000);
            connection.setUseCaches(false);
            connection.setRequestProperty(request.keyHeader(), request.keyPrefix() + new String(key, StandardCharsets.US_ASCII));
            connection.setRequestProperty("Accept", request.stream() ? "text/event-stream" : "application/json");
            if (request.body() != null) {
                byte[] data = request.body().toString().getBytes(StandardCharsets.UTF_8);
                connection.setRequestMethod("POST");
                connection.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                connection.setDoOutput(true);
                connection.setFixedLengthStreamingMode(data.length);
                try (OutputStream output = connection.getOutputStream()) { output.write(data); }
            }
            int status = connection.getResponseCode();
            if (status != 200) {
                String code = GeminiProtocol.error(status);
                if (status == 400) try (InputStream error = connection.getErrorStream()) {
                    if (error != null) code = GeminiProtocol.error(status,
                        new String(PrivateJsonStore.readBounded(error, 32768), StandardCharsets.UTF_8));
                } catch (IOException ignored) { /* Keep the safe code. */ }
                throw new GeminiProtocol.Failure(code);
            }
            try (InputStream stream = connection.getInputStream()) {
                T value = response.read(stream);
                if (cancellation.cancelled()) throw new GeminiProtocol.Failure("CANCELLED");
                return value;
            }
        } catch (SocketTimeoutException timeout) {
            throw new GeminiProtocol.Failure(cancellation.cancelled() ? "CANCELLED" : "TIMEOUT");
        } catch (IOException io) {
            throw new GeminiProtocol.Failure(cancellation.cancelled() ? "CANCELLED" : "OFFLINE");
        } finally {
            cancellation.clear();
            connection.disconnect();
        }
    }

    static String serviceCode(String code) {
        return switch (code) {
            case "rate_limit_exceeded", "insufficient_quota" -> "QUOTA";
            case "invalid_api_key" -> "INVALID_KEY";
            case "model_not_found" -> "MODEL_UNAVAILABLE";
            case "content_filter", "content_policy_violation" -> "BLOCKED";
            default -> "SERVICE";
        };
    }
}
