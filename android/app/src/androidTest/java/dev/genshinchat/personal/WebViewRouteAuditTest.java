package dev.genshinchat.personal;

import android.content.Intent;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** Actual packaged adapter test. No credentials, real private files or external connections. */
@RunWith(AndroidJUnit4.class)
public class WebViewRouteAuditTest {
    private String evaluate(MainActivity activity, String code) throws Exception {
        CountDownLatch latch = new CountDownLatch(1);
        AtomicReference<String> result = new AtomicReference<>();
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> activity.getBridge().getWebView().evaluateJavascript(code, value -> { result.set(value); latch.countDown(); }));
        assertTrue(latch.await(20, TimeUnit.SECONDS));
        return result.get();
    }
    private void await(MainActivity activity, String expression) throws Exception {
        long deadline = System.currentTimeMillis() + 60000;
        while (System.currentTimeMillis() < deadline) {
            if ("true".equals(evaluate(activity, expression))) return;
            Thread.sleep(250);
        }
        fail("WebView readiness timed out");
    }
    @Test public void virtualRoutesReturnForbiddenWhilePackagedAssetsRemainAvailable() throws Exception {
        var instrumentation = InstrumentationRegistry.getInstrumentation();
        MainActivity activity = (MainActivity) instrumentation.startActivitySync(new Intent(instrumentation.getTargetContext(), MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        try {
            await(activity, "document.readyState === 'complete' && !!window.Capacitor");
            evaluate(activity, "window.__routeAudit = null; (async () => { try { const paths=['/_capacitor_file_/nonexistent-audit-fixture','/%5fcapacitor_file_/nonexistent-audit-fixture','/_capacitor_content_/nonexistent-audit-fixture','/_capacitor_http_interceptor_','/_capacitor_https_interceptor_']; const statuses=[]; for(const path of paths) statuses.push((await fetch(path)).status); const asset=await fetch('/favicon.png'); window.__routeAudit = statuses.every(s=>s===403) && asset.status===200 ? 'ok' : 'bad'; } catch { window.__routeAudit='error'; } })();");
            await(activity, "window.__routeAudit !== null");
            assertEquals("\"ok\"", evaluate(activity, "window.__routeAudit"));
        } finally { instrumentation.runOnMainSync(activity::finish); }
    }
}
