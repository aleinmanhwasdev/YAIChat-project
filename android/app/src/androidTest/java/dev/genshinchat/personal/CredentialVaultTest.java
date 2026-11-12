package dev.genshinchat.personal;

import android.content.Context;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.Arrays;
import java.util.UUID;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
public class CredentialVaultTest {
    @Test public void encryptsWithRandomIvAndDeletesWithoutAPlaintextFallback() throws Exception {
        Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();
        File directory = new File(context.getCacheDir(),"vault-test-"+UUID.randomUUID()); assertTrue(directory.mkdirs());
        CredentialVault vault = new CredentialVault(directory, "genshinchat.test."+UUID.randomUUID());
        String fixture = "fictitious-test-credential-not-usable";
        try {
            assertFalse(vault.present()); vault.save(fixture); assertTrue(vault.present()); assertEquals(fixture,vault.get());
            File encrypted = new File(directory,"gemini-key.enc"); byte[] first = Files.readAllBytes(encrypted.toPath());
            assertFalse(new String(first, StandardCharsets.ISO_8859_1).contains(fixture));
            vault.save(fixture); assertFalse(Arrays.equals(first,Files.readAllBytes(encrypted.toPath())));
            vault.delete(); assertFalse(vault.present()); assertFalse(encrypted.exists());
        } finally { vault.delete(); directory.delete(); }
    }
}
