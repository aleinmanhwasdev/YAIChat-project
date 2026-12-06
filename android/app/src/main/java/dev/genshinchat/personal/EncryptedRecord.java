package dev.genshinchat.personal;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.AtomicFile;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Each record has its own Keystore entry and authenticates its purpose. */
final class EncryptedRecord {
    private final File path;
    private final String alias;
    private static final int IV_SIZE = 12;

    EncryptedRecord(File directory, String purpose) {
        path = new File(directory, "yaichat-" + purpose + ".enc");
        alias = "yaichat.alpha." + purpose + ".v1";
    }

    private KeyStore keyStore() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        return store;
    }

    boolean exists() {
        return path.exists() || new File(path + ".bak").exists() || new File(path + ".new").exists();
    }

    byte[] read() throws Exception {
        SecretKey key = (SecretKey) keyStore().getKey(alias, null);
        if (key == null) throw new IOException("Missing key material");
        byte[] data;
        try (FileInputStream stream = new AtomicFile(path).openRead()) {
            data = PrivateJsonStore.readBounded(stream, 8192);
        }
        if (data.length < 1 + IV_SIZE + 16 || data[0] != 1) throw new IOException("Invalid encrypted record");
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, data, 1, IV_SIZE));
        cipher.updateAAD(alias.getBytes(StandardCharsets.UTF_8));
        return cipher.doFinal(data, 1 + IV_SIZE, data.length - 1 - IV_SIZE);
    }

    void write(byte[] plain) throws Exception {
        KeyStore store = keyStore();
        SecretKey key = (SecretKey) store.getKey(alias, null);
        if (key == null) {
            KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
            generator.init(new KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setKeySize(256).setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setRandomizedEncryptionRequired(true).build());
            key = generator.generateKey();
        }
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, key);
        cipher.updateAAD(alias.getBytes(StandardCharsets.UTF_8));
        if (cipher.getIV().length != IV_SIZE) throw new IOException("Unexpected IV length");
        byte[] encrypted = cipher.doFinal(plain);
        AtomicFile atomic = new AtomicFile(path);
        FileOutputStream stream = atomic.startWrite();
        try {
            stream.write(1);
            stream.write(cipher.getIV());
            stream.write(encrypted);
            atomic.finishWrite(stream);
        } catch (Exception exception) {
            atomic.failWrite(stream);
            throw exception;
        }
        byte[] confirmed = read();
        try {
            if (!MessageDigest.isEqual(plain, confirmed)) throw new IOException("Encrypted record was not committed");
        } finally { Arrays.fill(confirmed, (byte) 0); }
    }

    void delete() throws Exception {
        KeyStore store = keyStore();
        if (store.containsAlias(alias)) store.deleteEntry(alias);
        new AtomicFile(path).delete();
        if (exists()) throw new IOException("Encrypted record still present");
    }
}
