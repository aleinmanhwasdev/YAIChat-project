package dev.genshinchat.personal;

import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.UUID;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** Requires Android Keystore. Fixtures cannot authenticate to any real service. */
@RunWith(AndroidJUnit4.class)
public class CredentialFormatsDeviceTest {
    @Test public void encryptsReadsReplacesAndDeletesDottedLongFixturesWithoutChangingChats() throws Exception {
        File temp = new File(InstrumentationRegistry.getInstrumentation().getTargetContext().getCacheDir(), "key-format-test-"+UUID.randomUUID());
        assertTrue(temp.mkdirs());
        CredentialVault vault = new CredentialVault(temp, "genshinchat.format-test."+UUID.randomUUID());
        PrivateJsonStore files = new PrivateJsonStore(temp);
        try {
            files.write("profile.json", "{\"fictitious\":true}");
            for (String value : new String[]{"AIza"+repeat("fictitious-",4), "AQ.fictitious-authorization.key-"+repeat("x",300), "AQ."+repeat("x",CredentialFormat.MAX_LENGTH-3)}) {
                vault.save(value); assertTrue(vault.present()); assertEquals(value,vault.get());
                byte[] first = encrypted(temp);
                assertFalse(new String(first,StandardCharsets.ISO_8859_1).contains(value));
                vault.save(value); assertFalse(Arrays.equals(first,encrypted(temp)));
                try { vault.save(" "+value); fail(); } catch (GeminiProtocol.Failure error) { assertEquals("KEY_FORMAT",error.code); }
                assertEquals(value,vault.get());
            }
            vault.delete(); assertFalse(vault.present());
            try { vault.get(); fail(); } catch (GeminiProtocol.Failure error) { assertEquals("NO_KEY",error.code); }
            assertEquals("{\"fictitious\":true}",files.read("profile.json"));
        } finally { vault.delete(); files.delete("profile.json"); deleteTree(temp); }
    }
    private byte[] encrypted(File directory) throws IOException {
        try (InputStream input = new FileInputStream(new File(directory,"gemini-key.enc"))) { return PrivateJsonStore.readBounded(input,CredentialFormat.MAX_LENGTH+30); }
    }
    private static String repeat(String text,int count) { StringBuilder result=new StringBuilder(); for(int i=0;i<count;i++)result.append(text);return result.toString(); }
    private static void deleteTree(File file) { File[] children=file.listFiles(); if(children!=null)for(File child:children)deleteTree(child);file.delete(); }
}
