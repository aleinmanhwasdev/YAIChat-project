package dev.genshinchat.personal;

import android.content.Context;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import java.io.*;
import java.util.UUID;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** Pending on a real Android runtime: only fictitious keys and an isolated test alias/directory. */
@RunWith(AndroidJUnit4.class)
public class CredentialLifecycleAuditTest {
    @Test public void replacementDeletionAndTamperFailClosedWithoutDeletingChats() throws Exception {
        Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();
        File temp = new File(context.getCacheDir(), "credential-audit-" + UUID.randomUUID());
        assertTrue(temp.mkdirs());
        CredentialVault vault = new CredentialVault(temp, "genshinchat.audit." + UUID.randomUUID());
        PrivateJsonStore files = new PrivateJsonStore(temp);
        String chat = "characters/varesa/chats/chat_" + UUID.randomUUID() + ".json";
        try {
            files.write(chat, "{\"messages\":[\"fictitious-history\"]}");
            vault.save("fictitious-first-audit-credential");
            vault.save("fictitious-second-audit-credential");
            assertEquals("fictitious-second-audit-credential", vault.get());
            File encrypted = new File(temp, "gemini-key.enc");
            byte[] data;
            try (InputStream input = new FileInputStream(encrypted)) { data = PrivateJsonStore.readBounded(input, 2048); }
            data[data.length - 1] ^= 1;
            try (OutputStream output = new FileOutputStream(encrypted)) { output.write(data); }
            try { vault.get(); fail("Tampered GCM data accepted"); } catch (javax.crypto.AEADBadTagException expected) { /* expected */ }
            vault.delete();
            assertFalse(vault.present());
            try { vault.get(); fail("Deleted key was returned"); } catch (GeminiProtocol.Failure expected) { assertEquals("NO_KEY", expected.code); }
            assertEquals("{\"messages\":[\"fictitious-history\"]}", files.read(chat));
        } finally {
            vault.delete(); files.delete(chat);
            deleteTree(temp);
        }
    }
    private static void deleteTree(File file) {
        File[] children = file.listFiles();
        if (children != null) for (File child : children) deleteTree(child);
        file.delete();
    }
}
