package dev.genshinchat.personal;

import android.app.Activity;
import android.content.Intent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.EnumMap;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import net.zetetic.database.sqlcipher.SQLiteDatabase;
import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(name = "YAIChat")
public final class YaiPlugin extends Plugin {
    static final String DATABASE = "yaichat-alpha.db";
    private final ExecutorService disk = Executors.newSingleThreadExecutor();
    private final ExecutorService network = Executors.newFixedThreadPool(3);
    private final Map<ProviderId, RemoteProvider> providers = new EnumMap<>(ProviderId.class);
    private final Map<ProviderId, Long> revisions = new EnumMap<>(ProviderId.class);
    private final Map<String, ProviderTransport.Cancellation> active = new ConcurrentHashMap<>();
    private YaiDatabase database;
    private boolean initialized;

    @Override public void load() {
        database = new YaiDatabase(getContext(), DATABASE);
        for (RemoteProvider adapter : new RemoteProvider[]{new GeminiAdapter(), new GrokAdapter(), new OpenAiAdapter()})
            providers.put(adapter.id(), adapter);
    }

    private <T> T onDisk(Callable<T> operation) throws Exception {
        try { return disk.submit(operation).get(); }
        catch (ExecutionException error) {
            if (error.getCause() instanceof Exception reason) throw reason;
            throw error;
        }
    }

    private void work(PluginCall call, ExecutorService executor, String fallback, Callable<JSObject> operation) {
        executor.execute(() -> {
            try { call.resolve(operation.call()); }
            catch (GeminiProtocol.Failure error) { call.reject(error.code, error.code); }
            catch (Exception | LinkageError error) { call.reject(fallback, fallback); }
        });
    }

    private void data(PluginCall call, Callable<JSObject> operation) { work(call, disk, "STORAGE", operation); }
    private ChatRecords chats() throws Exception { return new ChatRecords(database.open()); }
    private CharacterRecords characters() throws Exception { return new CharacterRecords(database.open()); }
    private ProviderRecords settings() throws Exception { return new ProviderRecords(database.open()); }
    private static JSObject empty() { return new JSObject(); }
    private static JSObject items(JSONArray rows) { return new JSObject().put("items", rows); }
    private static ProviderId provider(PluginCall call) { return ProviderId.parse(call.getString("provider")); }
    private EncryptedRecord vault(ProviderId provider) { return new EncryptedRecord(getContext().getNoBackupFilesDir(), "api-" + provider.id); }
    private long revision(ProviderId provider) { return revisions.getOrDefault(provider, 0L); }

    @PluginMethod public void initialize(PluginCall call) { data(call, () -> {
        SQLiteDatabase db = database.open();
        if (!initialized) {
            db.execSQL("UPDATE messages SET status='failed', error='SERVICE' WHERE status='pending'");
            initialized = true;
        }
        ChatRecords records = new ChatRecords(db);
        return new JSObject().put("profile", records.document(true)).put("settings", records.document(false))
            .put("chats", records.summaries());
    }); }

    @PluginMethod public void listChats(PluginCall call) { data(call, () -> items(chats().summaries())); }

    @PluginMethod public void loadChat(PluginCall call) { data(call, () ->
        JSObject.fromJSONObject(chats().load(call.getString("character"), call.getString("id")))); }

    @PluginMethod public void saveChat(PluginCall call) { data(call, () -> { chats().save(call.getObject("chat")); return empty(); }); }

    @PluginMethod public void deleteChat(PluginCall call) { data(call, () -> {
        chats().remove(call.getString("character"), call.getString("id"));
        return empty();
    }); }

    @PluginMethod public void saveProfile(PluginCall call) { data(call, () -> {
        chats().putDocument(true, call.getObject("value"));
        return empty();
    }); }

    @PluginMethod public void saveSettings(PluginCall call) { data(call, () -> {
        chats().putDocument(false, call.getObject("value"));
        return empty();
    }); }

    @PluginMethod public void listCharacters(PluginCall call) { data(call, () -> items(characters().list())); }

    @PluginMethod public void saveCharacter(PluginCall call) { data(call, () -> {
        characters().save(call.getObject("character"));
        return empty();
    }); }

    @PluginMethod public void deleteCharacter(PluginCall call) { data(call, () -> {
        characters().remove(call.getString("id"));
        return empty();
    }); }

    @PluginMethod public void listMemories(PluginCall call) { data(call, () -> items(characters().memories(call.getString("character")))); }

    @PluginMethod public void saveMemory(PluginCall call) { data(call, () -> {
        characters().saveMemory(call.getString("character"), call.getObject("memory"));
        return empty();
    }); }

    @PluginMethod public void deleteMemory(PluginCall call) { data(call, () -> {
        characters().removeMemory(call.getString("character"), call.getString("id"));
        return empty();
    }); }

    @PluginMethod public void pickPhoto(PluginCall call) {
        try {
            StoreValues.id(call.getString("id"));
            Intent picker = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
            startActivityForResult(call, picker, "photoSelected");
        } catch (RuntimeException error) { call.reject("STORAGE", "STORAGE"); }
    }

    @ActivityCallback private void photoSelected(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) { call.resolve(empty()); return; }
        data(call, () -> {
            characters().photo(call.getString("id"), PhotoImport.read(getContext().getContentResolver(), result.getData().getData()));
            return empty();
        });
    }

    @PluginMethod public void clearPhoto(PluginCall call) { data(call, () -> {
        characters().photo(call.getString("id"), null);
        return empty();
    }); }

    @PluginMethod public void keyStatus(PluginCall call) { data(call, () -> {
        EncryptedRecord record = vault(provider(call));
        if (!record.exists()) return new JSObject().put("present", false);
        byte[] key = record.read();
        try { return new JSObject().put("present", key.length > 0); }
        finally { Arrays.fill(key, (byte) 0); }
    }); }

    @PluginMethod public void saveKey(PluginCall call) {
        String entered = call.getString("key");
        call.getData().remove("key");
        data(call, () -> {
            if (entered == null || !entered.matches("[A-Za-z0-9_.~-]{12,512}")) throw new GeminiProtocol.Failure("INVALID_KEY");
            ProviderId provider = provider(call);
            invalidate(provider);
            byte[] key = entered.getBytes(StandardCharsets.US_ASCII);
            try { vault(provider).write(key); }
            finally { Arrays.fill(key, (byte) 0); }
            return empty();
        });
    }

    @PluginMethod public void deleteKey(PluginCall call) { data(call, () -> {
        ProviderId provider = provider(call);
        // A database failure must not prevent deleting the credential.
        revisions.put(provider, revision(provider) + 1);
        vault(provider).delete();
        settings().setCache(provider, null);
        return empty();
    }); }

    private void invalidate(ProviderId provider) throws Exception {
        revisions.put(provider, revision(provider) + 1);
        settings().setCache(provider, null);
    }

    @PluginMethod public void getCatalog(PluginCall call) { data(call, () -> {
        ProviderId id = provider(call);
        ProviderRecords records = settings();
        ProviderRecords.Cache cache = records.cache(id);
        ProviderRecords.Choice choice = records.choice();
        return catalogResult(cache).put("selectedProvider", choice.provider().id)
            .put("selectedModel", choice.model()).put("remembered", records.remembered(id));
    }); }

    private static JSObject catalogResult(ProviderRecords.Cache cache) {
        return items(cache.models()).put("fetchedAt", cache.fetchedAt()).put("fresh", cache.fresh());
    }

    private byte[] getKey(ProviderId id) throws Exception {
        EncryptedRecord record = vault(id);
        if (!record.exists()) throw new GeminiProtocol.Failure("NO_KEY");
        try { return record.read(); }
        catch (Exception error) { throw new GeminiProtocol.Failure("STORAGE"); }
    }

    record Access(long revision, byte[] key, ProviderRecords.Cache cache) {}

    private Access access(ProviderId id) throws Exception {
        ProviderRecords.Cache cache = settings().cache(id);
        return new Access(revision(id), getKey(id), cache);
    }

    private ProviderRecords.Cache refresh(ProviderId id, Access access, ProviderTransport.Cancellation cancellation) throws Exception {
        RemoteProvider adapter = providers.get(id);
        try {
            JSONArray list = adapter.catalog(request -> ProviderTransport.catalog(request, access.key(), cancellation));
            ProviderRecords.Cache newCache = new ProviderRecords.Cache(list, System.currentTimeMillis());
            return onDisk(() -> {
                requireRevision(id, access);
                settings().setCache(id, newCache);
                return newCache;
            });
        } catch (GeminiProtocol.Failure error) {
            if ("INVALID_KEY".equals(error.code)) onDisk(() -> {
                if (revision(id) == access.revision()) settings().setCache(id, null);
                return null;
            });
            throw error;
        }
    }

    private void requireRevision(ProviderId id, Access access) throws Exception {
        if (revision(id) != access.revision()) throw new GeminiProtocol.Failure("CANCELLED");
    }

    @PluginMethod public void refreshCatalog(PluginCall call) { work(call, network, "SERVICE", () -> {
        ProviderId id = provider(call);
        Access access = onDisk(() -> access(id));
        try { return catalogResult(refresh(id, access, new ProviderTransport.Cancellation())); }
        finally { Arrays.fill(access.key(), (byte) 0); }
    }); }

    @PluginMethod public void selectModel(PluginCall call) { data(call, () -> {
        settings().choose(provider(call), call.getString("model"));
        return empty();
    }); }

    @PluginMethod public void generate(PluginCall call) {
        String request;
        try { request = StoreValues.id(call.getString("requestId")); }
        catch (IllegalArgumentException error) { call.reject("SERVICE", "SERVICE"); return; }
        ProviderTransport.Cancellation cancellation = new ProviderTransport.Cancellation();
        if (active.putIfAbsent(request, cancellation) != null) { call.reject("BUSY", "BUSY"); return; }
        work(call, network, "SERVICE", () -> {
            try {
                JSONArray turns = validateTurns(call.getArray("turns"));
                String instructions = StoreValues.text(call.getString("instructions"), 16000, false);
                ProviderRecords.Choice choice = onDisk(() -> settings().choiceFor(call.getString("chatId")));
                if (choice.model() == null) throw new GeminiProtocol.Failure("MODEL_UNAVAILABLE");
                ProviderId id = choice.provider();
                Access access = onDisk(() -> access(id));
                try {
                    ProviderRecords.Cache cache = access.cache().fresh() ? access.cache() : refresh(id, access, cancellation);
                    int inputLimit = cache.inputLimit(choice.model());
                    turns = withinBudget(turns, instructions, inputLimit);
                    onDisk(() -> { requireRevision(id, access); return null; });
                    RemoteProvider adapter = providers.get(id);
                    RemoteProvider.Request payload = adapter.generation(choice.model(), instructions, turns);
                    RemoteProvider.Answer answer;
                    try {
                        answer = ProviderTransport.execute(payload, access.key(), cancellation, stream ->
                            adapter.stream(stream, delta -> {
                                if (cancellation.cancelled()) throw new GeminiProtocol.Failure("CANCELLED");
                                notifyListeners("responseDelta", new JSObject().put("requestId", request).put("text", delta));
                            }));
                    } catch (GeminiProtocol.Failure error) {
                        if ("MODEL_UNAVAILABLE".equals(error.code) || "INVALID_KEY".equals(error.code)) onDisk(() -> {
                            if (revision(id) == access.revision()) settings().setCache(id, null);
                            return null;
                        });
                        throw error;
                    }
                    return new JSObject().put("text", answer.text()).put("truncated", answer.truncated())
                        .put("provider", id.id).put("model", choice.model()).put("sources", new JSONArray());
                } finally { Arrays.fill(access.key(), (byte) 0); }
            } finally { active.remove(request, cancellation); }
        });
    }

    private static JSONArray validateTurns(JSONArray input) throws Exception {
        if (input == null || input.length() < 1 || input.length() > 101 || input.length() % 2 == 0)
            throw new IllegalArgumentException();
        JSONArray turns = new JSONArray();
        int size = 0;
        for (int index = 0; index < input.length(); index++) {
            JSONObject row = input.getJSONObject(index);
            String role = index % 2 == 0 ? "user" : "assistant";
            String text = StoreValues.text(row, "text", 24000, false);
            size += text.getBytes(StandardCharsets.UTF_8).length;
            if (!role.equals(row.getString("role")) || size > 48000) throw new IllegalArgumentException();
            turns.put(new JSONObject().put("role", role).put("text", text));
        }
        return turns;
    }

    private static JSONArray withinBudget(JSONArray turns, String instructions, int inputLimit) throws Exception {
        if (inputLimit <= 0) return turns;
        int budget = inputLimit - instructions.getBytes(StandardCharsets.UTF_8).length - 2048;
        int first = turns.length() - 1;
        int count = turns.getJSONObject(first).getString("text").getBytes(StandardCharsets.UTF_8).length + 16;
        if (count > budget) throw new GeminiProtocol.Failure("CONTEXT_LIMIT");
        while (first >= 2) {
            int added = 32 + turns.getJSONObject(first - 2).getString("text").getBytes(StandardCharsets.UTF_8).length
                + turns.getJSONObject(first - 1).getString("text").getBytes(StandardCharsets.UTF_8).length;
            if (count + added > budget) break;
            count += added;
            first -= 2;
        }
        JSONArray result = new JSONArray();
        for (int index = first; index < turns.length(); index++) result.put(turns.getJSONObject(index));
        return result;
    }

    @PluginMethod public void cancel(PluginCall call) {
        String request = call.getString("requestId");
        ProviderTransport.Cancellation cancellation = request == null ? null : active.get(request);
        if (cancellation != null) cancellation.cancel();
        call.resolve();
    }

    @Override protected void handleOnDestroy() {
        for (ProviderTransport.Cancellation item : active.values()) item.cancel();
        network.shutdown();
        disk.submit(() -> database.close());
        disk.shutdown();
    }
}
