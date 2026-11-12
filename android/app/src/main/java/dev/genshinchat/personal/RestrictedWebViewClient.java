package dev.genshinchat.personal;

import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;
import java.io.ByteArrayInputStream;
import java.util.Collections;

/** Uses Capacitor's supported WebViewClient extension point; keeps normal asset/link handling. */
final class RestrictedWebViewClient extends BridgeWebViewClient {
    RestrictedWebViewClient(Bridge bridge) { super(bridge); }
    @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        if (WebResourcePolicy.blocked(request.getUrl().getPath())) {
            return new WebResourceResponse("text/plain", "UTF-8", 403, "Forbidden", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }
        return super.shouldInterceptRequest(view, request);
    }
    @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        return WebResourcePolicy.blocked(request.getUrl().getPath()) || super.shouldOverrideUrlLoading(view, request);
    }
}
