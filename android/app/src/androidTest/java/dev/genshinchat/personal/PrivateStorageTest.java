package dev.genshinchat.personal;

import android.content.Context;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.io.File;
import java.util.UUID;
import static org.junit.Assert.*;

/** Requires an Android emulator/device. No real credentials, no network. */
@RunWith(AndroidJUnit4.class)
public class PrivateStorageTest {
    @Test public void atomicFilesRemainPrivateAndRejectTraversal() throws Exception {
        Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();
        File temp = new File(context.getCacheDir(),"storage-test-"+UUID.randomUUID());
        PrivateJsonStore store = new PrivateJsonStore(temp);
        String path = "characters/varesa/chats/chat_"+UUID.randomUUID()+".json";
        store.write(path,"{\"messages\":[]}"); assertEquals("{\"messages\":[]}",store.read(path));
        store.write(path,"{\"messages\":[1]}"); assertEquals("{\"messages\":[1]}",store.read(path));
        try { store.read("../gemini-key.enc"); fail(); } catch (java.io.IOException expected) { /* rejected */ }
        store.delete(path); assertNull(store.read(path));
    }
}
