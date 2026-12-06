package dev.genshinchat.personal;

import android.content.Context;
import android.database.Cursor;
import java.io.File;
import java.io.InputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Arrays;
import net.zetetic.database.Logger;
import net.zetetic.database.NoopTarget;
import net.zetetic.database.sqlcipher.SQLiteDatabase;
import net.zetetic.database.sqlcipher.SQLiteOpenHelper;

final class YaiDatabase implements AutoCloseable {
    static final int VERSION = 1;
    private final Context context;
    private final String name;
    private SQLiteOpenHelper helper;
    private SQLiteDatabase database;

    YaiDatabase(Context context, String name) {
        this.context = context.getApplicationContext();
        this.name = name;
    }

    // Owned by one storage executor. Never fall back to plaintext or recreate an existing database.
    SQLiteDatabase open() throws Exception {
        if (database != null) return database;
        System.loadLibrary("sqlcipher");
        Logger.setTarget(new NoopTarget());
        File path = context.getDatabasePath(name);
        EncryptedRecord envelope = new EncryptedRecord(context.getNoBackupFilesDir(), name + "-database");
        byte[] password;
        if (envelope.exists()) {
            password = envelope.read();
        } else {
            if (path.exists() || new File(path + "-journal").exists() || new File(path + "-wal").exists())
                throw new IOException("Missing database envelope");
            password = new byte[32];
            new SecureRandom().nextBytes(password);
        }
        try {
            if (password.length != 32) throw new IOException("Invalid database key size");
            if (!envelope.exists()) envelope.write(password);
            helper = new SQLiteOpenHelper(context, name, password, null, VERSION, 0,
                    (damaged, corruption) -> { /* Never delete corrupt files. The calling operation reports STORAGE. */ }, null, false) {
                @Override public void onConfigure(SQLiteDatabase connection) {
                    connection.setForeignKeyConstraintsEnabled(true);
                    connection.execSQL("PRAGMA temp_store=MEMORY");
                    try (Cursor cursor = connection.rawQuery("PRAGMA secure_delete=ON", null)) {
                        if (!cursor.moveToFirst() || cursor.getInt(0) != 1) throw new IllegalStateException("Secure delete unavailable");
                    }
                }

                @Override public void onCreate(SQLiteDatabase connection) {
                    try (InputStream schema = context.getAssets().open("yaichat/schema-1.sql")) {
                        String sql = new String(PrivateJsonStore.readBounded(schema, 65536), StandardCharsets.UTF_8);
                        for (String statement : sql.split(";")) {
                            if (!statement.trim().isEmpty()) connection.execSQL(statement.trim());
                        }
                    } catch (IOException exception) {
                        throw new IllegalStateException("Missing schema", exception);
                    }
                }

                @Override public void onUpgrade(SQLiteDatabase connection, int from, int to) {
                    throw new IllegalStateException("Unsupported schema upgrade");
                }
            };
            database = helper.getWritableDatabase();
            return database;
        } finally {
            Arrays.fill(password, (byte) 0);
        }
    }

    @Override public void close() {
        if (helper != null) helper.close();
        database = null;
        helper = null;
    }
}
