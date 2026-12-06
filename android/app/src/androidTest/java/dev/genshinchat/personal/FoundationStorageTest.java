package dev.genshinchat.personal;

import android.content.Context;
import android.database.sqlite.SQLiteConstraintException;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
public class FoundationStorageTest {
    private static final String NOW = "2026-12-05T18:00:00.000Z";
    private final Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();

    private static String id() { return UUID.randomUUID().toString(); }

    private static JSONObject chat(String id, String owner, String text) throws Exception {
        return new JSONObject().put("schemaVersion", 1).put("id", id).put("character", owner)
            .put("title", "Fixture de conversación").put("mode", "general").put("createdAt", NOW).put("updatedAt", NOW)
            .put("messages", new JSONArray().put(new JSONObject().put("id", id()).put("text", text)
                .put("role", "user").put("status", "pending").put("createdAt", NOW)));
    }

    @Test public void encryptedStorageReopensAndEnforcesForeignKeysAndMemoryOwnership() throws Exception {
        String name = "fixture-" + id() + ".db", first = id(), second = id(), one = id(), two = id(), memory = id();
        try (YaiDatabase store = new YaiDatabase(context, name)) {
            var db = store.open();
            CharacterRecords people = new CharacterRecords(db);
            JSONObject person = new JSONObject().put("id", first).put("name", "Ada")
                .put("personality", "Curiosa").put("definition", "Bibliotecaria");
            people.save(person);
            people.save(new JSONObject(person.toString()).put("id", second).put("name", "Bea"));
            people.save(new JSONObject(person.toString()).put("name", "Ada editada"));
            people.saveMemory(first, new JSONObject().put("id", memory).put("text", "Le gusta leer").put("updatedAt", NOW));
            assertEquals(0, people.memories(second).length());
            assertThrows(IllegalArgumentException.class, () -> people.removeMemory(second, memory));
            people.saveMemory(first, new JSONObject().put("id", memory).put("text", "Le gusta escribir").put("updatedAt", NOW));
            assertEquals("Le gusta escribir", people.memories(first).getJSONObject(0).getString("text"));
            ChatRecords chats = new ChatRecords(db);
            chats.save(chat(one, first, "Mensaje uno"));
            chats.save(chat(two, first, "Mensaje dos"));
            assertThrows(SQLiteConstraintException.class, () -> people.remove(first));
            assertThrows(SQLiteConstraintException.class, () -> chats.save(chat(id(), id(), "Huérfano")));
        }
        try (FileInputStream file = new FileInputStream(context.getDatabasePath(name))) {
            byte[] header = new byte[16];
            assertEquals(16, file.read(header));
            assertFalse(new String(header, StandardCharsets.US_ASCII).startsWith("SQLite format 3"));
        }
        try (YaiDatabase reopened = new YaiDatabase(context, name)) {
            var db = reopened.open();
            var records = new ChatRecords(db);
            assertEquals("Mensaje uno", records.load(first, one).getJSONArray("messages").getJSONObject(0).getString("text"));
            assertEquals("Mensaje dos", records.load(first, two).getJSONArray("messages").getJSONObject(0).getString("text"));
            assertEquals("Ada editada", new CharacterRecords(db).get(first).getString("name"));
            records.remove(first, one);
            records.remove(first, two);
            new CharacterRecords(db).remove(first);
            assertEquals(0, new CharacterRecords(db).memories(first).length());
            ProviderRecords providers = new ProviderRecords(db);
            JSONArray models = new JSONArray().put(RemoteProvider.model("gpt-6-luna", "Luna", 0));
            providers.setCache(ProviderId.OPENAI, new ProviderRecords.Cache(models, System.currentTimeMillis()));
            providers.choose(ProviderId.OPENAI, "gpt-6-luna");
            assertEquals(ProviderId.OPENAI, providers.choice().provider());
            assertThrows(GeminiProtocol.Failure.class, () -> providers.choose(ProviderId.GROK, "gpt-6-luna"));
        } finally { removeDatabase(name); }
    }

    @Test public void credentialRecordsAreSeparateAndCannotBeReadAfterDeletion() throws Exception {
        String suffix = id();
        EncryptedRecord gemini = new EncryptedRecord(context.getNoBackupFilesDir(), "gemini-fixture-" + suffix);
        EncryptedRecord openAi = new EncryptedRecord(context.getNoBackupFilesDir(), "openai-fixture-" + suffix);
        byte[] a = "fictional-gemini-value".getBytes(StandardCharsets.US_ASCII);
        byte[] b = "fictional-openai-value".getBytes(StandardCharsets.US_ASCII);
        try {
            gemini.write(a);
            openAi.write(b);
            assertArrayEquals(a, gemini.read());
            assertArrayEquals(b, openAi.read());
            gemini.delete();
            assertFalse(gemini.exists());
            assertArrayEquals(b, openAi.read());
            assertThrows(Exception.class, gemini::read);
        } finally { gemini.delete(); openAi.delete(); }
    }

    @Test public void legacyMigrationRollsBackOnConflictAndIsIdempotent() throws Exception {
        String name = "migration-" + id() + ".db", varesa = id(), yae = id(), conflict = id();
        File root = new File(context.getCacheDir(), "staged-" + id());
        try (YaiDatabase target = new YaiDatabase(context, name)) {
            LegacyImport migration = new LegacyImport(target.open());
            ChatRecords records = new ChatRecords(target.open());
            write(root, "profile.json", "{\"schemaVersion\":1,\"name\":\"Perfil V1\",\"chatName\":\"Luz\",\"avatar\":\"spark\"}");
            write(root, "settings.json", "{\"schemaVersion\":1,\"compact\":true,\"decorations\":false}");
            write(root, "characters/varesa/chats/chat_" + varesa + ".json", chat(varesa, "varesa", "Mensaje V1 de Varesa").toString());
            File second = write(root, "characters/yae_miko/chats/chat_" + yae + ".json", chat(yae, "yae", "Mensaje V1 de Yae").toString());
            File bad = write(root, "characters/raiden/chats/chat_" + conflict + ".json", chat(conflict, "raiden", "Existe en destino").toString());
            records.save(chat(conflict, "raiden", "Destino"));
            assertThrows(Exception.class, () -> migration.importFrom(root));
            assertNull(records.owner(varesa));
            assertNull(records.document(true));
            // Correct a fixture copy before retrying. The importer itself never writes in staging.
            records.remove("raiden", conflict);
            assertFalse(migration.importFrom(root).alreadyImported());
            var repeated = migration.importFrom(root);
            assertTrue(repeated.alreadyImported());
            assertEquals(3, repeated.chats());
            assertEquals(3, repeated.messages());
            assertEquals("Luz", records.document(true).getString("chatName"));
            assertTrue(records.document(false).getBoolean("compact"));
            JSONObject message = records.load("yae", yae).getJSONArray("messages").getJSONObject(0);
            assertEquals("Mensaje V1 de Yae", message.getString("text"));
            assertEquals("failed", message.getString("status"));
            try (FileInputStream original = new FileInputStream(second)) {
                assertTrue(new String(PrivateJsonStore.readBounded(original, 65536), StandardCharsets.UTF_8).contains("pending"));
            }
            assertTrue(bad.exists());
        } finally { removeDatabase(name); clearFixture(root); }
    }

    private void removeDatabase(String name) throws Exception {
        context.deleteDatabase(name);
        new EncryptedRecord(context.getNoBackupFilesDir(), name + "-database").delete();
    }

    private static File write(File root, String path, String value) throws Exception {
        File file = new File(root, path);
        if (!file.getParentFile().isDirectory()) assertTrue(file.getParentFile().mkdirs());
        try (FileOutputStream stream = new FileOutputStream(file)) { stream.write(value.getBytes(StandardCharsets.UTF_8)); }
        return file;
    }

    private static void clearFixture(File file) {
        File[] children = file.listFiles();
        if (children != null) for (File child : children) clearFixture(child);
        file.delete();
    }
}
