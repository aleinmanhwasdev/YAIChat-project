package dev.genshinchat.personal;

import android.content.Intent;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.util.UUID;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicReference;
import static org.junit.Assert.*;

/** Runs the actual packaged WebView and Capacitor plugin, with no API key or remote calls. */
@RunWith(AndroidJUnit4.class)
public class BridgeIntegrationTest {
    private String evaluate(MainActivity activity, String code) throws Exception {
        CountDownLatch latch = new CountDownLatch(1); AtomicReference<String> result = new AtomicReference<>();
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> activity.getBridge().getWebView().evaluateJavascript(code, value -> { result.set(value); latch.countDown(); }));
        assertTrue("WebView callback timed out", latch.await(20,TimeUnit.SECONDS)); return result.get();
    }
    private void await(MainActivity activity, String expression) throws Exception {
        long deadline = System.currentTimeMillis()+60000;
        while (System.currentTimeMillis()<deadline) { if ("true".equals(evaluate(activity,expression))) return; Thread.sleep(250); }
        fail("Packaged bridge readiness timed out");
    }
    @Test public void packagedAppUsesTheNativeEncryptedRepository() throws Exception {
        var instrumentation = InstrumentationRegistry.getInstrumentation();
        Intent intent = new Intent(instrumentation.getTargetContext(),MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        MainActivity activity = (MainActivity) instrumentation.startActivitySync(intent);
        try {
            await(activity,"!!window.Capacitor && typeof window.Capacitor.nativePromise === 'function' && document.readyState === 'complete'");
            assertEquals("\"android\"",evaluate(activity,"window.Capacitor.getPlatform()"));
            String id = UUID.randomUUID().toString();
            evaluate(activity, """
                window.__probe = 'running';
                (async () => {
                    const call = (method,args = {}) => window.Capacitor.nativePromise('YAIChat', method, args);
                    const id = '%s', now = new Date().toISOString();
                    try {
                        await call('initialize');
                        await call('saveChat',{chat:{schemaVersion:1,id,character:'varesa',mode:'general',title:'Native fixture',createdAt:now,updatedAt:now,messages:[]}});
                        const chat = await call('loadChat',{id,character:'varesa'});
                        const rows = await call('listChats');
                        window.__probe = chat.id === id && rows.items.some(row => row.id === id) ? 'ok' : 'bad';
                        await call('deleteChat',{id,character:'varesa'});
                    } catch { window.__probe = 'error'; }
                })();
                """.formatted(id));
            await(activity,"window.__probe !== 'running'"); assertEquals("\"ok\"",evaluate(activity,"window.__probe"));
        } finally { instrumentation.runOnMainSync(activity::finish); }
    }
}
