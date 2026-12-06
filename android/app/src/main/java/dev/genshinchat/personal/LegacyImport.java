package dev.genshinchat.personal;

import android.content.ContentValues;
import android.database.Cursor;
import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import net.zetetic.database.sqlcipher.SQLiteDatabase;
import org.json.JSONArray;
import org.json.JSONObject;

/** Imports a staged copy of the V1 tree. No plugin entry point accesses another app's files. */
final class LegacyImport {
    private static final int MAX_BYTES = 16 * 1024 * 1024;
    record Result(boolean alreadyImported, int chats, int messages) {}
    private final SQLiteDatabase db;

    LegacyImport(SQLiteDatabase db) { this.db = db; }

    Result importFrom(File staging) throws Exception {
        if (!staging.isDirectory()) throw new IOException("Missing V1 staging directory");
        Inventory source = new Inventory(staging.getCanonicalFile());
        JSONObject profile = source.document("profile.json", false);
        JSONObject settings = source.document("settings.json", false);
        List<JSONObject> chats = new ArrayList<>();
        for (String folder : new String[]{"varesa", "yae_miko", "raiden"}) {
            String character = "yae_miko".equals(folder) ? "yae" : folder;
            String directory = "characters/" + folder + "/chats";
            File files = source.path(directory);
            if (!files.exists()) continue;
            File[] entries = files.listFiles();
            if (entries == null) throw new IOException("Invalid V1 chat directory");
            Arrays.sort(entries, Comparator.comparing(File::getName));
            for (File entry : entries) {
                String name = entry.getName();
                if (!name.startsWith("chat_")) continue;
                if (!name.endsWith(".json")) throw new IOException("Recover staged V1 chat file first");
                if (chats.size() >= 5000) throw new IOException("Too many V1 chats");
                String id = StoreValues.id(name.substring(5, name.length() - 5));
                JSONObject value = source.document(directory + "/" + name, true);
                if (!character.equals(value.getString("character")) || !id.equals(value.getString("id")))
                    throw new IOException("V1 chat identity mismatch");
                JSONArray messages = value.getJSONArray("messages");
                for (int index = 0; index < messages.length(); index++) {
                    JSONObject message = messages.getJSONObject(index);
                    if ("pending".equals(message.getString("status"))) {
                        message.put("status", "failed").put("error", "SERVICE");
                    }
                }
                chats.add(value);
            }
        }
        if (profile == null && settings == null && chats.isEmpty()) throw new IOException("Empty V1 snapshot");
        String digest = source.digest();
        db.beginTransaction();
        try {
            try (Cursor existing = db.rawQuery("SELECT digest,chats,messages FROM legacy_import WHERE id=1", null)) {
                if (existing.moveToFirst()) {
                    if (!digest.equals(existing.getString(0))) throw new IOException("V1 snapshot differs from the imported snapshot");
                    return new Result(true, existing.getInt(1), existing.getInt(2));
                }
            }
            ChatRecords records = new ChatRecords(db);
            if (profile != null && records.document(true) == null) records.putDocument(true, profile);
            if (settings != null && records.document(false) == null) records.putDocument(false, settings);
            int count = 0;
            for (JSONObject chat : chats) {
                records.write(chat, true);
                count += verify(chat, records.load(chat.getString("character"), chat.getString("id")));
            }
            try (Cursor foreign = db.rawQuery("PRAGMA foreign_key_check", null);
                 Cursor integrity = db.rawQuery("PRAGMA quick_check", null)) {
                if (foreign.moveToFirst() || !integrity.moveToFirst() || !"ok".equals(integrity.getString(0)))
                    throw new IOException("Failed SQLite migration checks");
            }
            ContentValues marker = new ContentValues();
            marker.put("id", 1);
            marker.put("digest", digest);
            marker.put("chats", chats.size());
            marker.put("messages", count);
            db.insertOrThrow("legacy_import", null, marker);
            db.setTransactionSuccessful();
            return new Result(false, chats.size(), count);
        } finally { db.endTransaction(); }
    }

    private static int verify(JSONObject original, JSONObject stored) throws Exception {
        for (String field : new String[]{"id", "character", "title", "mode", "createdAt", "updatedAt"})
            if (!original.getString(field).equals(stored.getString(field))) throw new IOException("V1 chat comparison failed");
        JSONArray expected = original.getJSONArray("messages"), actual = stored.getJSONArray("messages");
        if (expected.length() != actual.length()) throw new IOException("V1 message count mismatch");
        for (int index = 0; index < expected.length(); index++) {
            JSONObject source = expected.getJSONObject(index), target = actual.getJSONObject(index);
            for (String field : new String[]{"id", "role", "text", "status", "createdAt", "error"})
                if (!source.optString(field).equals(target.optString(field))) throw new IOException("V1 message comparison failed");
            JSONArray expectedSources = source.optJSONArray("sources"), actualSources = target.optJSONArray("sources");
            if (expectedSources == null && actualSources == null) continue;
            if (expectedSources == null || actualSources == null || expectedSources.length() != actualSources.length())
                throw new IOException("V1 sources comparison failed");
            for (int offset = 0; offset < expectedSources.length(); offset++)
                for (String field : new String[]{"title", "uri"})
                    if (!expectedSources.getJSONObject(offset).getString(field).equals(actualSources.getJSONObject(offset).getString(field)))
                        throw new IOException("V1 sources comparison failed");
        }
        return actual.length();
    }

    private static final class Inventory {
        private final File directory;
        private final MessageDigest digest = MessageDigest.getInstance("SHA-256");
        private int remaining = 64 * 1024 * 1024;

        Inventory(File directory) throws Exception { this.directory = directory; }

        File path(String name) throws IOException {
            File file = new File(directory, name);
            if (!file.getCanonicalFile().equals(file.getAbsoluteFile())) throw new IOException("V1 staging contains a link");
            return file;
        }

        JSONObject document(String name, boolean required) throws Exception {
            File file = path(name);
            if (path(name + ".bak").exists() || path(name + ".new").exists())
                throw new IOException("Recover staged V1 JSON first");
            if (!file.exists() && !required) return null;
            byte[] data;
            try (java.io.FileInputStream stream = new java.io.FileInputStream(file)) {
                data = PrivateJsonStore.readBounded(stream, Math.min(MAX_BYTES, remaining));
            }
            remaining -= data.length;
            digest.update(name.getBytes(StandardCharsets.UTF_8));
            digest.update((byte) 0);
            digest.update(data);
            digest.update((byte) 0);
            return new JSONObject(new String(data, StandardCharsets.UTF_8));
        }

        String digest() {
            return android.util.Base64.encodeToString(digest.digest(), android.util.Base64.NO_WRAP);
        }
    }
}
