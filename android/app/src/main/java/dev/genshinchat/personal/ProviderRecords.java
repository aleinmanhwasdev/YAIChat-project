package dev.genshinchat.personal;

import android.content.ContentValues;
import android.database.Cursor;
import net.zetetic.database.sqlcipher.SQLiteDatabase;
import org.json.JSONArray;
import org.json.JSONObject;

final class ProviderRecords {
    static final long TTL = 24 * 60 * 60 * 1000L;
    record Cache(JSONArray models, long fetchedAt) {
        boolean fresh() {
            long age = System.currentTimeMillis() - fetchedAt;
            return fetchedAt > 0 && age >= 0 && age < TTL;
        }

        int inputLimit(String model) throws Exception {
            for (int index = 0; index < models.length(); index++) {
                JSONObject value = models.getJSONObject(index);
                if (model.equals(value.getString("id"))) return value.getInt("inputLimit");
            }
            throw new GeminiProtocol.Failure("MODEL_UNAVAILABLE");
        }
    }
    record Choice(ProviderId provider, String model) {}
    private final SQLiteDatabase db;

    ProviderRecords(SQLiteDatabase db) { this.db = db; }

    Cache cache(ProviderId provider) throws Exception {
        try (Cursor cursor = db.rawQuery("SELECT catalog,fetched_at FROM providers WHERE id=?", new String[]{provider.id})) {
            if (!cursor.moveToFirst() || cursor.isNull(0)) return new Cache(new JSONArray(), 0);
            return new Cache(new JSONArray(cursor.getString(0)), cursor.getLong(1));
        }
    }

    void setCache(ProviderId provider, Cache cache) {
        ContentValues values = new ContentValues();
        if (cache == null) {
            values.putNull("catalog");
            values.putNull("fetched_at");
        } else {
            values.put("catalog", cache.models().toString());
            values.put("fetched_at", cache.fetchedAt());
        }
        db.update("providers", values, "id=?", new String[]{provider.id});
    }

    Choice choice() {
        try (Cursor cursor = db.rawQuery("SELECT provider,model FROM preferences WHERE id=1", null)) {
            if (!cursor.moveToFirst()) throw new IllegalStateException();
            return new Choice(ProviderId.parse(cursor.getString(0)), cursor.getString(1));
        }
    }

    String remembered(ProviderId provider) {
        try (Cursor cursor = db.rawQuery("SELECT model FROM provider_models WHERE provider=?", new String[]{provider.id})) {
            return cursor.moveToFirst() ? cursor.getString(0) : null;
        }
    }

    void requireModel(ProviderId provider, String model) throws Exception {
        Cache cache = cache(provider);
        if (!cache.fresh()) throw new GeminiProtocol.Failure("MODEL_UNAVAILABLE");
        cache.inputLimit(model);
    }

    void choose(ProviderId provider, String model) throws Exception {
        requireModel(provider, RemoteProvider.modelId(model));
        db.beginTransaction();
        try {
            ContentValues row = new ContentValues();
            row.put("provider", provider.id);
            row.put("model", model);
            db.replaceOrThrow("provider_models", null, row);
            db.update("preferences", row, "id=1", null);
            db.setTransactionSuccessful();
        } finally { db.endTransaction(); }
    }

    Choice choiceFor(String chatId) throws Exception {
        String owner = new ChatRecords(db).owner(chatId);
        if (owner == null) throw new IllegalArgumentException();
        JSONObject character = new CharacterRecords(db).get(owner);
        if (character.has("provider")) return new Choice(ProviderId.parse(character.getString("provider")), character.getString("model"));
        return choice();
    }
}
