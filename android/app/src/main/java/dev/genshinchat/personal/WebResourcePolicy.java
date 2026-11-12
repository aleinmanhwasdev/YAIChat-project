package dev.genshinchat.personal;

/** These Capacitor virtual routes are not needed by our private JSON bridge. */
final class WebResourcePolicy {
    static boolean blocked(String decodedPath) {
        return decodedPath != null && (decodedPath.startsWith("/_capacitor_file_")
            || decodedPath.startsWith("/_capacitor_content_")
            || decodedPath.startsWith("/_capacitor_http_interceptor_")
            || decodedPath.startsWith("/_capacitor_https_interceptor_"));
    }
}
