package dev.genshinchat.personal;

import android.util.AtomicFile;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

/** All operations run on the plugin's single file executor. No credentials belong here. */
final class PrivateJsonStore {
    static final int MAX_BYTES = 16 * 1024 * 1024;
    private final File root;
    PrivateJsonStore(File filesDir) throws IOException {
        root = new File(filesDir, "GenshinChat").getCanonicalFile();
        if (!root.isDirectory() && !root.mkdirs()) throw new IOException("STORAGE");
    }
    private File resolve(String path, boolean directory) throws IOException {
        String chars = "characters/(varesa|yae_miko|raiden)/chats";
        String uuid = "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}";
        boolean valid = path != null && (directory ? path.matches(chars) : path.matches("(profile|settings|index)\\.json") || path.matches(chars + "/chat_" + uuid + "\\.json"));
        if (!valid) throw new IOException("STORAGE");
        File file = new File(root, path).getCanonicalFile();
        if (!file.getPath().startsWith(root.getPath() + File.separator)) throw new IOException("STORAGE");
        return file;
    }
    String read(String path) throws IOException {
        File file = resolve(path, false);
        if (!file.exists() && !new File(file.getPath() + ".bak").exists()) return null;
        AtomicFile atomic = new AtomicFile(file);
        try (InputStream input = atomic.openRead()) {
            return new String(readBounded(input, MAX_BYTES), StandardCharsets.UTF_8);
        }
    }
    void write(String path, String value) throws IOException {
        if (value == null) throw new IOException("STORAGE");
        byte[] bytes = value.getBytes(StandardCharsets.UTF_8);
        if (bytes.length > MAX_BYTES) throw new IOException("STORAGE");
        File file = resolve(path, false), parent = file.getParentFile();
        if (!parent.isDirectory() && !parent.mkdirs()) throw new IOException("STORAGE");
        AtomicFile atomic = new AtomicFile(file); FileOutputStream out = null;
        try { out = atomic.startWrite(); out.write(bytes); atomic.finishWrite(out); }
        catch (IOException e) { if (out != null) atomic.failWrite(out); throw new IOException("STORAGE"); }
    }
    void delete(String path) throws IOException {
        File file = resolve(path, false); new AtomicFile(file).delete();
        if (file.exists() || new File(file.getPath() + ".bak").exists()) throw new IOException("STORAGE");
    }
    String[] list(String path) throws IOException {
        File directory = resolve(path, true);
        if (!directory.exists()) return new String[0];
        String[] files = directory.list(); if (files == null) throw new IOException("STORAGE");
        Set<String> names = new TreeSet<>();
        for (String name : files) {
            if (name.endsWith(".json.bak")) names.add(name.substring(0, name.length() - 4));
            else if (name.endsWith(".json")) names.add(name);
        }
        return names.toArray(new String[0]);
    }
    static byte[] readBounded(InputStream input, int max) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream(); byte[] buffer = new byte[8192]; int read;
        while ((read = input.read(buffer)) != -1) { if (out.size() + read > max) throw new IOException("SIZE_LIMIT"); out.write(buffer, 0, read); }
        return out.toByteArray();
    }
}
