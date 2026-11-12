package dev.genshinchat.personal;

import org.junit.Test;
import static org.junit.Assert.*;

public class WebResourcePolicyTest {
    @Test public void privateFilesContentAndNativeHttpRoutesAreBlocked() {
        for (String path : new String[]{"/_capacitor_file_/data/user/0/dev.genshinchat.personal/files/profile.json",
            "/_capacitor_content_/private", "/_capacitor_http_interceptor_", "/_capacitor_https_interceptor_", "/_capacitor_file_/../private"}) {
            assertTrue(path, WebResourcePolicy.blocked(path));
        }
    }
    @Test public void appAssetsAndOrdinaryExternalLinkPathsAreNotBlocked() {
        for (String path : new String[]{"/", "/index.html", "/assets/index.js", "/unsupported.html", "/guide"}) assertFalse(path, WebResourcePolicy.blocked(path));
        assertFalse(WebResourcePolicy.blocked(null));
    }
}
