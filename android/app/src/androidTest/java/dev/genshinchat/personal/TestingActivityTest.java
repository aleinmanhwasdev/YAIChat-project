package dev.genshinchat.personal;

import android.content.Intent;
import android.view.WindowManager;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
public class TestingActivityTest {
    private String evaluate(MainActivity activity,String code) throws Exception {
        CountDownLatch latch=new CountDownLatch(1);AtomicReference<String> result=new AtomicReference<>();
        InstrumentationRegistry.getInstrumentation().runOnMainSync(()->activity.getBridge().getWebView().evaluateJavascript(code,value->{result.set(value);latch.countDown();}));
        assertTrue(latch.await(20,TimeUnit.SECONDS));return result.get();
    }
    @Test public void ownActivityAllowsCaptureAndResumesWithPrivateWebViewSettings() throws Exception {
        var instrumentation=InstrumentationRegistry.getInstrumentation();
        assertEquals("dev.genshinchat.personal.diagnostic",instrumentation.getTargetContext().getPackageName());
        Intent intent=new Intent(instrumentation.getTargetContext(),MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        MainActivity activity=(MainActivity)instrumentation.startActivitySync(intent);
        try {
            long deadline=System.currentTimeMillis()+60000;
            while(System.currentTimeMillis()<deadline && !"true".equals(evaluate(activity,"document.readyState === 'complete' && !!window.Capacitor")))Thread.sleep(250);
            assertEquals("true",evaluate(activity,"document.readyState === 'complete' && !!window.Capacitor"));
            instrumentation.runOnMainSync(()->{
                assertEquals(0,activity.getWindow().getAttributes().flags & WindowManager.LayoutParams.FLAG_SECURE);
                assertFalse(activity.getBridge().getWebView().getSettings().getAllowFileAccess());
                assertFalse(activity.getBridge().getWebView().getSettings().getAllowContentAccess());
            });
            evaluate(activity,"window.__resumeFixture='fictitious-local-resume'");
            instrumentation.runOnMainSync(()->activity.moveTaskToBack(true));
            instrumentation.runOnMainSync(()->instrumentation.getTargetContext().startActivity(intent));
            instrumentation.waitForIdleSync();
            assertEquals("\"fictitious-local-resume\"",evaluate(activity,"window.__resumeFixture"));
        } finally { instrumentation.runOnMainSync(activity::finish); }
    }
}
