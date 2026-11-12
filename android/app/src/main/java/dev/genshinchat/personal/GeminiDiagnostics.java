package dev.genshinchat.personal;

import android.content.Context;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.AtomicFile;
import java.io.*;
import java.nio.charset.StandardCharsets;

/** Process singleton also survives Activity/bridge recreation without resetting the budget. */
final class GeminiDiagnostics {
    private static DiagnosticSession instance;
    static synchronized DiagnosticSession get(Context context) throws Exception {
        if (instance != null) return instance;
        Context app = context.getApplicationContext();
        AtomicFile file = new AtomicFile(new File(app.getNoBackupFilesDir(), "gemini-diagnostic-session.json"));
        DiagnosticSession.Store store = new DiagnosticSession.Store() {
            public String read() throws Exception {
                try (InputStream input = file.openRead()) { return new String(PrivateJsonStore.readBounded(input, 16384), StandardCharsets.UTF_8); }
                catch (FileNotFoundException error) { if (file.getBaseFile().exists()) throw error; return null; }
            }
            public void write(String value) throws Exception {
                FileOutputStream output = null;
                try { output = file.startWrite(); output.write(value.getBytes(StandardCharsets.UTF_8)); file.finishWrite(output); }
                catch (Exception error) { if (output != null) file.failWrite(output); throw error; }
            }
        };
        DiagnosticSession.Clock clock = new DiagnosticSession.Clock() {
            public long elapsed() { return SystemClock.elapsedRealtime(); }
            public int boot() {
                try { return Settings.Global.getInt(app.getContentResolver(), Settings.Global.BOOT_COUNT, -1); }
                catch (RuntimeException ignored) { return -1; } // Unknown boot: conservative cooldown on recovery.
            }
        };
        instance = new DiagnosticSession(store, clock); return instance;
    }
}
