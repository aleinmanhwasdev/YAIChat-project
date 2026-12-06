package dev.genshinchat.personal;

import android.content.ContentValues;
import android.database.Cursor;
import net.zetetic.database.sqlcipher.SQLiteDatabase;
import org.json.JSONArray;
import org.json.JSONObject;

final class ChatRecords {
    private static final String META = "id, character, title, mode, created_at, updated_at";
    private final SQLiteDatabase db;

    ChatRecords(SQLiteDatabase db) { this.db = db; }

    private JSONObject metadata(Cursor cursor) throws Exception {
        return new JSONObject().put("schemaVersion", 1).put("id", cursor.getString(0))
            .put("character", cursor.getString(1)).put("title", cursor.getString(2))
            .put("mode", cursor.getString(3)).put("createdAt", cursor.getString(4)).put("updatedAt", cursor.getString(5));
    }

    JSONArray summaries() throws Exception {
        JSONArray result = new JSONArray();
        String query = "SELECT " + META + ", (SELECT count(*) FROM messages WHERE chat=c.id), "
            + "(SELECT substr(text,1,120) FROM messages WHERE chat=c.id ORDER BY ordinal DESC LIMIT 1) "
            + "FROM conversations c ORDER BY updated_at DESC,id";
        try (Cursor cursor = db.rawQuery(query, null)) {
            while (cursor.moveToNext()) result.put(metadata(cursor).put("count", cursor.getInt(6))
                .put("preview", cursor.isNull(7) ? "" : cursor.getString(7)));
        }
        return result;
    }

    JSONObject load(String character, String id) throws Exception {
        JSONObject result;
        try (Cursor cursor = db.rawQuery("SELECT " + META + " FROM conversations WHERE id=? AND character=?",
                new String[]{ StoreValues.id(id), StoreValues.character(character) })) {
            if (!cursor.moveToFirst()) throw new IllegalArgumentException();
            result = metadata(cursor);
        }
        JSONArray messages = new JSONArray();
        try (Cursor cursor = db.rawQuery("SELECT id, role, text, created_at, status, error, sources, provider, model "
                + "FROM messages WHERE chat=? ORDER BY ordinal", new String[]{id})) {
            while (cursor.moveToNext()) {
                JSONObject row = new JSONObject().put("id", cursor.getString(0)).put("role", cursor.getString(1))
                    .put("text", cursor.getString(2)).put("createdAt", cursor.getString(3)).put("status", cursor.getString(4));
                if (!cursor.isNull(5)) row.put("error", cursor.getString(5));
                if (!cursor.isNull(6)) row.put("sources", new JSONArray(cursor.getString(6)));
                if (!cursor.isNull(7)) row.put("provider", cursor.getString(7)).put("model", cursor.getString(8));
                messages.put(row);
            }
        }
        return result.put("messages", messages);
    }

    String owner(String id) {
        try (Cursor cursor = db.rawQuery("SELECT character FROM conversations WHERE id=?", new String[]{StoreValues.id(id)})) {
            return cursor.moveToFirst() ? cursor.getString(0) : null;
        }
    }

    void write(JSONObject chat, boolean insertOnly) throws Exception {
        if (chat.getInt("schemaVersion") != 1) throw new IllegalArgumentException();
        String id = StoreValues.id(chat.getString("id"));
        String character = StoreValues.character(chat.getString("character"));
        JSONArray messages = chat.getJSONArray("messages");
        if (messages.length() > 15000) throw new IllegalArgumentException();
        ContentValues values = new ContentValues();
        values.put("title", StoreValues.text(chat, "title", 70, false));
        values.put("mode", StoreValues.choice(chat.getString("mode"), "general", "personaje"));
        values.put("created_at", StoreValues.date(chat, "createdAt"));
        values.put("updated_at", StoreValues.date(chat, "updatedAt"));
        String previous = owner(id);
        if (previous == null) {
            values.put("id", id);
            values.put("character", character);
            db.insertOrThrow("conversations", null, values);
        } else {
            if (insertOnly || !previous.equals(character)) throw new IllegalArgumentException();
            db.update("conversations", values, "id=?", new String[]{id});
            db.delete("messages", "chat=?", new String[]{id});
        }
        for (int index = 0; index < messages.length(); index++) {
            JSONObject message = messages.getJSONObject(index);
            ContentValues row = new ContentValues();
            row.put("chat", id);
            row.put("id", StoreValues.id(message.getString("id")));
            row.put("ordinal", index);
            row.put("role", StoreValues.choice(message.getString("role"), "user", "model"));
            row.put("text", StoreValues.text(message, "text", 262144, false));
            row.put("created_at", StoreValues.date(message, "createdAt"));
            row.put("status", StoreValues.choice(message.getString("status"), "pending", "sent", "failed"));
            if (message.has("error")) row.put("error", StoreValues.choice(message.getString("error"), "NO_KEY", "INVALID_KEY",
                "OFFLINE", "QUOTA", "MODEL_UNAVAILABLE", "TIMEOUT", "BLOCKED", "SERVICE", "UNSUPPORTED", "STORAGE", "BUSY", "CANCELLED", "CONTEXT_LIMIT"));
            if (message.has("sources")) {
                JSONArray sources = message.getJSONArray("sources");
                JSONArray safe = new JSONArray();
                if (sources.length() > 50) throw new IllegalArgumentException();
                for (int offset = 0; offset < sources.length(); offset++) {
                    JSONObject source = sources.getJSONObject(offset);
                    safe.put(new JSONObject().put("title", StoreValues.text(source, "title", 1024, true))
                        .put("uri", StoreValues.text(source, "uri", 4096, true)));
                }
                row.put("sources", safe.toString());
            }
            if (message.has("provider")) {
                row.put("provider", ProviderId.parse(message.getString("provider")).id);
                row.put("model", RemoteProvider.modelId(message.getString("model")));
            }
            db.insertOrThrow("messages", null, row);
        }
    }

    void save(JSONObject chat) throws Exception {
        db.beginTransaction();
        try {
            write(chat, false);
            db.setTransactionSuccessful();
        } finally { db.endTransaction(); }
    }

    void remove(String character, String id) {
        if (db.delete("conversations", "id=? AND character=?", new String[]{StoreValues.id(id), StoreValues.character(character)}) != 1)
            throw new IllegalArgumentException();
    }

    JSONObject document(boolean profile) throws Exception {
        try (Cursor cursor = db.rawQuery("SELECT body FROM " + (profile ? "profile" : "settings") + " WHERE id=1", null)) {
            return cursor.moveToFirst() ? new JSONObject(cursor.getString(0)) : null;
        }
    }

    void putDocument(boolean profile, JSONObject payload) throws Exception {
        if (payload.getInt("schemaVersion") != 1) throw new IllegalArgumentException();
        JSONObject document = new JSONObject().put("schemaVersion", 1);
        if (profile) {
            document.put("name", StoreValues.text(payload, "name", 60, false))
                .put("chatName", StoreValues.text(payload, "chatName", 60, false))
                .put("avatar", StoreValues.choice(payload.getString("avatar"), "flower", "leaf", "spark", "heart", "sun"));
        } else {
            document.put("compact", payload.getBoolean("compact")).put("decorations", payload.getBoolean("decorations"));
        }
        ContentValues row = new ContentValues();
        row.put("id", 1);
        row.put("body", document.toString());
        db.replaceOrThrow(profile ? "profile" : "settings", null, row);
    }
}
