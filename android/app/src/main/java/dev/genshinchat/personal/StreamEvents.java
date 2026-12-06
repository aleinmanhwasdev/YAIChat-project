package dev.genshinchat.personal;

import java.io.BufferedReader;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;

final class StreamEvents {
    @FunctionalInterface interface Event { boolean accept(String data) throws Exception; }

    static boolean read(InputStream raw, Event event) throws Exception {
        InputStream bounded = new FilterInputStream(raw) {
            int availableBytes = 4 * 1024 * 1024;

            @Override public int read() throws IOException {
                if (availableBytes <= 0) throw new IOException();
                int value = super.read();
                if (value != -1) availableBytes--;
                return value;
            }

            @Override public int read(byte[] bytes, int start, int count) throws IOException {
                if (availableBytes <= 0) throw new IOException();
                int read = in.read(bytes, start, Math.min(count, availableBytes));
                if (read > 0) availableBytes -= read;
                return read;
            }
        };
        BufferedReader reader = new BufferedReader(new InputStreamReader(bounded, StandardCharsets.UTF_8));
        StringBuilder data = new StringBuilder();
        for (String line; (line = reader.readLine()) != null;) {
            if (line.isEmpty() && data.length() > 0) {
                if (event.accept(data.toString())) return true;
                data.setLength(0);
            } else if (line.startsWith("data:")) {
                if (data.length() > 0) data.append('\n');
                data.append(line.substring(line.length() > 5 && line.charAt(5) == ' ' ? 6 : 5));
                if (data.length() > 524288) throw new IOException();
            }
        }
        return data.length() > 0 && event.accept(data.toString());
    }

    static final class Text {
        private final StringBuilder text = new StringBuilder();

        void append(String value, RemoteProvider.Delta delta) throws Exception {
            if (value.isEmpty()) return;
            if (text.length() + value.length() > 200000) throw new GeminiProtocol.Failure("SERVICE");
            text.append(value);
            delta.accept(value);
        }

        RemoteProvider.Answer finish(boolean truncated) throws Exception {
            if (text.toString().trim().isEmpty()) throw new GeminiProtocol.Failure("BLOCKED");
            return new RemoteProvider.Answer(text.toString(), truncated);
        }
    }
}
