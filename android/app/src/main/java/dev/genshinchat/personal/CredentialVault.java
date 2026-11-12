package dev.genshinchat.personal;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.AtomicFile;
import java.io.*;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Arrays;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;

/** Non-exportable Android Keystore AES key. Ciphertext is excluded from Android backups. */
final class CredentialVault {
    private static final String ALIAS = "genshinchat.gemini.v1";
    private final File file;
    private final String alias;
    CredentialVault(File noBackupFilesDir) { this(noBackupFilesDir, ALIAS); }
    CredentialVault(File noBackupFilesDir, String alias) { file = new File(noBackupFilesDir, "gemini-key.enc"); this.alias = alias; }
    private KeyStore store() throws Exception { KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null); return ks; }
    synchronized boolean present() throws Exception {
        if (!file.exists() && !new File(file.getPath() + ".bak").exists()) return false;
        String ignored = get(); return !ignored.isEmpty();
    }
    synchronized void save(String value) throws Exception {
        if (value == null || !value.matches("[A-Za-z0-9_-]{20,256}")) throw new GeminiProtocol.Failure("INVALID_KEY");
        KeyStore ks = store();
        SecretKey secret = (SecretKey) ks.getKey(alias, null);
        if (secret == null) {
            KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
            generator.init(new KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256).setRandomizedEncryptionRequired(true).build());
            secret = generator.generateKey();
        }
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding"); cipher.init(Cipher.ENCRYPT_MODE, secret);
        byte[] plain = value.getBytes(StandardCharsets.UTF_8);
        byte[] encrypted;
        try { encrypted = cipher.doFinal(plain); } finally { Arrays.fill(plain, (byte) 0); }
        byte[] iv = cipher.getIV();
        byte[] data = ByteBuffer.allocate(2 + iv.length + encrypted.length).put((byte) 1).put((byte) iv.length).put(iv).put(encrypted).array();
        AtomicFile atomic = new AtomicFile(file); FileOutputStream output = null;
        try { output = atomic.startWrite(); output.write(data); atomic.finishWrite(output); }
        catch (Exception error) { if (output != null) atomic.failWrite(output); throw error; }
    }
    synchronized String get() throws Exception {
        if (!file.exists() && !new File(file.getPath() + ".bak").exists()) throw new GeminiProtocol.Failure("NO_KEY");
        byte[] data;
        try (InputStream input = new AtomicFile(file).openRead()) { data = PrivateJsonStore.readBounded(input, 2048); }
        if (data.length < 30 || data[0] != 1 || data[1] != 12) throw new IOException("STORAGE");
        SecretKey key = (SecretKey) store().getKey(alias, null);
        if (key == null) throw new IOException("STORAGE");
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding"); cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, Arrays.copyOfRange(data, 2, 14)));
        byte[] plain = cipher.doFinal(Arrays.copyOfRange(data, 14, data.length));
        try { return new String(plain, StandardCharsets.UTF_8); } finally { Arrays.fill(plain, (byte) 0); }
    }
    synchronized void delete() throws Exception {
        new AtomicFile(file).delete();
        if (file.exists() || new File(file.getPath() + ".bak").exists()) throw new IOException("STORAGE");
        KeyStore ks = store(); if (ks.containsAlias(alias)) ks.deleteEntry(alias);
    }
}
