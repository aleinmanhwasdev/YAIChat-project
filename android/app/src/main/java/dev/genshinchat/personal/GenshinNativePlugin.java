package dev.genshinchat.personal;

import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.os.Build;
import android.os.PersistableBundle;
import org.json.*;
import java.util.*;
import java.util.concurrent.*;

@CapacitorPlugin(name = "GenshinNative")
public final class GenshinNativePlugin extends Plugin {
    private final ExecutorService disk = Executors.newSingleThreadExecutor();
    private final ExecutorService network = Executors.newFixedThreadPool(2);
    private final Set<String> requests = ConcurrentHashMap.newKeySet();
    private PrivateJsonStore files;
    private CredentialVault vault;
    private GeminiClient client;
    @Override public void load() {
        try { files = new PrivateJsonStore(getContext().getFilesDir()); } catch (Exception ignored) { /* Fail closed on use. */ }
        vault = new CredentialVault(getContext().getNoBackupFilesDir()); client = new GeminiClient(vault);
    }
    interface Work { JSObject run() throws Exception; }
    private void work(PluginCall call, ExecutorService executor, String fallback, Work action) {
        executor.execute(() -> {
            try { call.resolve(action.run()); }
            catch (GeminiProtocol.Failure error) { call.reject(error.code, error.code); }
            catch (Exception error) { call.reject(fallback, fallback); }
            // Never attach Throwable or raw provider messages to a PluginCall rejection.
        });
    }
    @PluginMethod public void readFile(PluginCall call) { work(call, disk, "STORAGE", () -> {
        String data = files.read(call.getString("path")); return new JSObject().put("data", data == null ? JSONObject.NULL : data);
    }); }
    @PluginMethod public void writeFile(PluginCall call) { work(call, disk, "STORAGE", () -> {
        String data = call.getString("data"); new JSONObject(data); // Only JSON documents, no opaque blobs.
        files.write(call.getString("path"), data); return new JSObject();
    }); }
    @PluginMethod public void deleteFile(PluginCall call) { work(call, disk, "STORAGE", () -> { files.delete(call.getString("path")); return new JSObject(); }); }
    @PluginMethod public void listFiles(PluginCall call) { work(call, disk, "STORAGE", () -> new JSObject().put("names", new JSONArray(Arrays.asList(files.list(call.getString("path")))))); }
    @PluginMethod public void keyStatus(PluginCall call) { work(call, disk, "STORAGE", () -> new JSObject().put("present", vault.present())); }
    @PluginMethod public void saveKey(PluginCall call) { work(call, disk, "STORAGE", () -> {
        String key = call.getString("key"); call.getData().remove("key"); vault.save(key); return new JSObject();
    }); }
    @PluginMethod public void deleteKey(PluginCall call) { work(call, disk, "STORAGE", () -> { vault.delete(); return new JSObject(); }); }
    @PluginMethod public void checkConnection(PluginCall call) { work(call, network, "SERVICE", () -> {
        DiagnosticSession session = GeminiDiagnostics.get(getContext()); session.beginNormal();
        try { client.check(); return new JSObject(); } finally { session.endNormal(); }
    }); }
    @PluginMethod public void generate(PluginCall call) {
        String id = call.getString("requestId");
        if (id == null || !id.matches("[0-9a-fA-F-]{36}") || !requests.add(id)) { call.reject("BUSY", "BUSY"); return; }
        work(call, network, "SERVICE", () -> {
            DiagnosticSession session = null; boolean entered = false;
            try {
                session = GeminiDiagnostics.get(getContext()); session.beginNormal(); entered = true;
                return JSObject.fromJSONObject(client.generate(call.getString("systemInstruction"), call.getArray("contents")));
            }
            finally { if (entered) session.endNormal(); requests.remove(id); }
        });
    }
    @PluginMethod public void diagnosticStatus(PluginCall call) { work(call, disk, "STORAGE", () -> JSObject.fromJSONObject(GeminiDiagnostics.get(getContext()).status())); }
    @PluginMethod public void startDiagnostics(PluginCall call) { work(call, disk, "STORAGE", () -> {
        DiagnosticSession session = GeminiDiagnostics.get(getContext()); session.start(); return JSObject.fromJSONObject(session.status());
    }); }
    @PluginMethod public void finishDiagnostics(PluginCall call) { work(call, disk, "STORAGE", () -> {
        DiagnosticSession session = GeminiDiagnostics.get(getContext()); session.finish(); return JSObject.fromJSONObject(session.status());
    }); }
    @PluginMethod public void runDiagnostic(PluginCall call) { work(call, network, "STORAGE", () -> {
        DiagnosticSession session = GeminiDiagnostics.get(getContext());
        session.run(call.getString("test"), call.getString("systemInstruction"), client);
        return JSObject.fromJSONObject(session.status());
    }); }
    @PluginMethod public void copyDiagnosticReport(PluginCall call) { work(call, disk, "STORAGE", () -> {
        String report = GeminiDiagnostics.get(getContext()).report();
        ClipboardManager clipboard = (ClipboardManager)getContext().getSystemService(Context.CLIPBOARD_SERVICE);
        ClipData clip = ClipData.newPlainText("Diagnóstico Gemini", report);
        if (Build.VERSION.SDK_INT >= 33) { PersistableBundle extras = new PersistableBundle(); extras.putBoolean("android.content.extra.IS_SENSITIVE", true); clip.getDescription().setExtras(extras); }
        clipboard.setPrimaryClip(clip); return new JSObject();
    }); }
    @Override protected void handleOnDestroy() { disk.shutdown(); network.shutdown(); }
}
