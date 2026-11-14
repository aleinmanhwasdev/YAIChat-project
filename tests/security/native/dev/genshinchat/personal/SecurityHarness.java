package dev.genshinchat.personal;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.Principal;
import java.security.cert.Certificate;
import java.util.*;
import javax.net.ssl.*;
import org.json.*;

/** Exercises production Java sources; HTTPS and Android AtomicFile/vault are fakes. */
public final class SecurityHarness {
    static int checks, opens;
    static FakeConnection last;
    static int status = 200;
    static String response = "{\"candidates\":[{\"finishReason\":\"STOP\",\"content\":{\"parts\":[{\"text\":\"fixture\"}]}}]}";
    static boolean timeout;
    static String fault = "";
    static Runnable duringRequest;
    static void check(boolean value, String label) {
        if (!value) throw new AssertionError(label);
        checks++; System.out.println("PASS " + label);
    }
    static final class FakeConnection extends HttpsURLConnection {
        ByteArrayOutputStream body = new ByteArrayOutputStream();
        boolean disconnected;
        FakeConnection(URL url) { super(url); }
        public void connect() throws IOException {
            if (fault.equals("connect")) throw new SocketTimeoutException("fictitious-sensitive-detail");
            if (fault.equals("dns")) throw new UnknownHostException("fictitious-sensitive-detail");
            if (fault.equals("tls")) throw new SSLHandshakeException("fictitious-sensitive-detail");
            if (fault.equals("network")) throw new ConnectException("fictitious-sensitive-detail");
        }
        public void disconnect() { disconnected = true; }
        public boolean usingProxy() { return false; }
        public String getCipherSuite() { return "TEST_ONLY"; }
        public Certificate[] getLocalCertificates() { return null; }
        public Certificate[] getServerCertificates() { return new Certificate[0]; }
        public Principal getPeerPrincipal() { return null; }
        public Principal getLocalPrincipal() { return null; }
        public OutputStream getOutputStream() throws IOException {
            if (fault.equals("write")) throw new SocketTimeoutException("fictitious-sensitive-detail");
            if (duringRequest != null) { Runnable action = duringRequest; duringRequest = null; action.run(); }
            return body;
        }
        public int getResponseCode() throws IOException { if (timeout) throw new SocketTimeoutException("fake secret must not escape"); return status; }
        public InputStream getInputStream() throws IOException {
            if (fault.equals("body")) throw new SocketTimeoutException("fictitious-sensitive-detail");
            return new ByteArrayInputStream(response.getBytes(StandardCharsets.UTF_8)); }
        public InputStream getErrorStream() { return new ByteArrayInputStream(response.getBytes(StandardCharsets.UTF_8)); }
    }
    static JSONArray contents() throws Exception { return new JSONArray("[{\"role\":\"user\",\"parts\":[{\"text\":\"fixture\"}]}]"); }
    static void failure(GeminiClient client, String expected) throws Exception {
        try { client.generate("audit", contents()); throw new AssertionError("request unexpectedly passed"); }
        catch (GeminiProtocol.Failure error) { check(error.code.equals(expected) && error.getMessage().equals(expected), "safe failure " + expected); }
    }
    public static void main(String[] args) throws Exception {
        URL.setURLStreamHandlerFactory(protocol -> {
            // JCE initializes local jar/file URLs; retain the JDK handlers for those.
            if (!protocol.equals("https")) return null;
            return new URLStreamHandler() { protected URLConnection openConnection(URL url) { opens++; return last = new FakeConnection(url); } };
        });
        CredentialVault vault = new CredentialVault(); GeminiClient client = new GeminiClient(vault);
        failure(client, "NO_KEY"); check(opens == 0, "no connection without credential");
        vault.save("fictitious-first-credential");
        check(client.generate("audit", contents()).getString("text").equals("fixture"), "success parses safe response");
        check(last.getURL().getHost().equals("generativelanguage.googleapis.com") && last.getURL().getProtocol().equals("https") && last.getURL().getQuery() == null, "fixed HTTPS host, no URL credential");
        check(last.getURL().getPath().equals("/v1/models/gemini-4-hydrogen:generateContent"), "Hydrogen uses the documented fixed Developer v1 endpoint");
        JSONObject config = new JSONObject(last.body.toString(StandardCharsets.UTF_8)).getJSONObject("generationConfig");
        check(config.getJSONObject("thinkingConfig").getString("thinkingLevel").equals("LOW") && config.length() == 2, "Hydrogen LOW without sampling parameters, tools or thinking budget");
        check(last.getRequestProperty("x-goog-api-key").equals("fictitious-first-credential"), "credential only in header");
        check(!last.body.toString(StandardCharsets.UTF_8).contains("fictitious-first"), "request JSON has no API credential");
        check(last.getConnectTimeout() == 15000 && last.getReadTimeout() == 60000 && !last.getInstanceFollowRedirects() && last.disconnected, "timeouts, redirects and disconnect");
        check(last.getHostnameVerifier() == HttpsURLConnection.getDefaultHostnameVerifier() && last.getSSLSocketFactory() == HttpsURLConnection.getDefaultSSLSocketFactory(), "default TLS verifier and socket factory retained");
        vault.save("fictitious-replacement-credential"); client.generate("audit", contents());
        check(last.getRequestProperty("x-goog-api-key").equals("fictitious-replacement-credential"), "client uses replaced credential");
        vault.delete(); int before = opens; failure(client, "NO_KEY"); check(opens == before, "deletion prevents subsequent connection");
        vault.save("fictitious-in-flight-credential"); duringRequest=vault::delete;
        client.generate("audit", contents());
        check(last.getRequestProperty("x-goog-api-key").equals("fictitious-in-flight-credential"), "documented residual: deletion does not cancel a previously captured in-flight credential");
        failure(client, "NO_KEY");
        String dotted = "AQ.fictitious-authorization.key-" + "x".repeat(300);
        vault.save(dotted); client.generate("audit", contents());
        check(last.getRequestProperty("x-goog-api-key").equals(dotted), "dotted long opaque credential reaches the fixed native header unchanged");
        try { vault.save(" " + dotted); throw new AssertionError(); }
        catch (GeminiProtocol.Failure error) { check(error.code.equals("KEY_FORMAT"), "local format failure is distinct from Google rejection"); }
        check(vault.get().equals(dotted), "invalid replacement preserves previously stored fake credential");
        vault.save("fictitious-restored-credential");
        for (int code : new int[]{301,302,307,308,400,401,403,404,408,429,500,503,504}) {
            status = code; response = "{\"error\":{\"message\":\"fictitious-secret-do-not-expose\"}}";
            before = opens; failure(client, GeminiProtocol.error(code)); check(opens == before+1, "no redirect/retry for HTTP " + code);
        }
        status=400; response="{\"error\":{\"details\":[{\"reason\":\"API_KEY_INVALID\"}],\"message\":\"fictitious-secret\"}}"; failure(client,"INVALID_KEY");
        status=403; response="{\"error\":{\"details\":[{\"reason\":\"API_KEY_INVALID\"}],\"message\":\"fictitious-secret\"}}"; failure(client,"INVALID_KEY");
        status=200; timeout=true; failure(client,"READ_TIMEOUT"); timeout=false;
        DiagnosticHarness.run(client);
        try { PrivateJsonStore.readBounded(new ByteArrayInputStream(new byte[9]),8); throw new AssertionError(); } catch(IOException expected) { check(true,"bounded response reader"); }
        Path temp=Files.createTempDirectory("genshin-audit-");
        try {
            PrivateJsonStore files=new PrivateJsonStore(temp.toFile());
            for(String path:new String[]{"../gemini-key.enc","/etc/passwd","profile.json/../settings.json","characters/varesa/chats/../../profile.json","characters/unknown/chats/chat_00000000-0000-4000-8000-000000000000.json","%2e%2e/profile.json","profile.json\0"}) {
                try { files.read(path); throw new AssertionError(path); } catch(IOException expected) { check(true,"reject path " + path.replace("\0","<NUL>")); }
            }
            files.write("profile.json","{}"); check(files.read("profile.json").equals("{}"),"allowed private JSON path");
            Path outside=Files.createDirectory(temp.resolve("outside"));
            Files.createDirectories(temp.resolve("GenshinChat/characters"));
            Files.createSymbolicLink(temp.resolve("GenshinChat/characters/varesa"), outside);
            try { files.read("characters/varesa/chats/chat_00000000-0000-4000-8000-000000000000.json"); throw new AssertionError(); } catch(IOException expected) { check(true,"canonical path rejects escaping symlink"); }
        } finally { try(var paths=Files.walk(temp)) { for(Path p:paths.sorted(Comparator.reverseOrder()).toList()) Files.delete(p); } }
        System.out.println("TOTAL " + checks + " assertions; no real network, no real credentials, no Android crypto execution");
    }
}
