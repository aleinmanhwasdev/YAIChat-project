package dev.genshinchat.personal;

import android.content.ContentValues;
import android.database.Cursor;
import android.util.Base64;
import net.zetetic.database.sqlcipher.SQLiteDatabase;
import org.json.JSONArray;
import org.json.JSONObject;

final class CharacterRecords {
    private final SQLiteDatabase db;
    private static final String COLUMNS = "id,name,personality,definition,builtin,photo,provider,model";

    CharacterRecords(SQLiteDatabase db) { this.db = db; }

    private JSONObject character(Cursor cursor, boolean withPhoto) throws Exception {
        JSONObject value = new JSONObject().put("id", cursor.getString(0)).put("name", cursor.getString(1))
            .put("personality", cursor.getString(2)).put("definition", cursor.getString(3)).put("builtin", cursor.getInt(4) != 0);
        if (withPhoto && !cursor.isNull(5)) value.put("photo", "data:image/jpeg;base64," + Base64.encodeToString(cursor.getBlob(5), Base64.NO_WRAP));
        if (!cursor.isNull(6)) value.put("provider", cursor.getString(6)).put("model", cursor.getString(7));
        return value;
    }

    JSONArray list() throws Exception {
        JSONArray result = new JSONArray();
        try (Cursor cursor = db.rawQuery("SELECT " + COLUMNS + " FROM characters ORDER BY builtin DESC, rowid", null)) {
            while (cursor.moveToNext()) result.put(character(cursor, true));
        }
        return result;
    }

    JSONObject get(String id) throws Exception {
        try (Cursor cursor = db.rawQuery("SELECT " + COLUMNS + " FROM characters WHERE id=?",
                new String[]{StoreValues.character(id)})) {
            if (!cursor.moveToFirst()) throw new IllegalArgumentException();
            return character(cursor, false);
        }
    }

    void save(JSONObject value) throws Exception {
        String id = StoreValues.id(value.getString("id"));
        ContentValues row = new ContentValues();
        row.put("name", StoreValues.text(value, "name", 60, false).trim());
        row.put("personality", StoreValues.text(value, "personality", 4000, true));
        row.put("definition", StoreValues.text(value, "definition", 8000, true));
        if (!value.isNull("provider")) {
            ProviderId provider = ProviderId.parse(value.getString("provider"));
            String model = RemoteProvider.modelId(value.getString("model"));
            JSONObject before;
            try { before = get(id); } catch (IllegalArgumentException missing) { before = new JSONObject(); }
            if (!provider.id.equals(before.optString("provider")) || !model.equals(before.optString("model")))
                new ProviderRecords(db).requireModel(provider, model);
            row.put("provider", provider.id);
            row.put("model", model);
        } else {
            if (!value.isNull("model")) throw new IllegalArgumentException();
            row.putNull("provider");
            row.putNull("model");
        }
        if (db.update("characters", row, "id=? AND builtin=0", new String[]{id}) == 0) {
            row.put("id", id);
            db.insertOrThrow("characters", null, row);
        }
    }

    void remove(String id) {
        if (db.delete("characters", "id=? AND builtin=0", new String[]{StoreValues.id(id)}) != 1)
            throw new IllegalArgumentException();
    }

    void photo(String id, byte[] encoded) {
        if (encoded != null && encoded.length > 65536) throw new IllegalArgumentException();
        ContentValues row = new ContentValues();
        if (encoded == null) row.putNull("photo"); else row.put("photo", encoded);
        if (db.update("characters", row, "id=? AND builtin=0", new String[]{StoreValues.id(id)}) != 1)
            throw new IllegalArgumentException();
    }

    JSONArray memories(String owner) throws Exception {
        JSONArray result = new JSONArray();
        try (Cursor cursor = db.rawQuery("SELECT id,text,updated_at FROM memories WHERE character=? ORDER BY updated_at DESC,id",
                new String[]{StoreValues.character(owner)})) {
            while (cursor.moveToNext()) result.put(new JSONObject().put("id", cursor.getString(0)).put("text", cursor.getString(1))
                .put("updatedAt", cursor.getString(2)));
        }
        return result;
    }

    void saveMemory(String character, JSONObject memory) throws Exception {
        String owner = StoreValues.character(character);
        String id = StoreValues.id(memory.getString("id"));
        ContentValues row = new ContentValues();
        row.put("text", StoreValues.text(memory, "text", 1200, false).trim());
        row.put("updated_at", StoreValues.date(memory, "updatedAt"));
        if (db.update("memories", row, "id=? AND character=?", new String[]{id, owner}) == 0) {
            row.put("id", id);
            row.put("character", owner);
            db.insertOrThrow("memories", null, row);
        }
    }

    void removeMemory(String character, String id) {
        if (db.delete("memories", "id=? AND character=?", new String[]{StoreValues.id(id), StoreValues.character(character)}) != 1)
            throw new IllegalArgumentException();
    }
}
