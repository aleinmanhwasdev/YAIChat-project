package dev.genshinchat.personal;

import org.junit.Test;
import static org.junit.Assert.*;

public class CredentialFormatTest {
    @Test public void acceptsOpaqueLegacyAndDottedAuthorizationFixturesWithoutPrefixRules() throws Exception {
        for (String value : new String[]{"AIza" + "not-a-real-key-".repeat(3), "AQ.fictitious_authorization.key-2026_" + "x".repeat(300), "other.fictitious-header_token+/=="}) {
            CredentialFormat.validate(value);
        }
    }
    @Test public void supportsBoundedLongOpaqueKeys() throws Exception {
        CredentialFormat.validate("AQ." + "x".repeat(CredentialFormat.MAX_LENGTH - 3));
        CredentialFormat.validate("x".repeat(20));
        for (String value : new String[]{"x".repeat(19), "x".repeat(CredentialFormat.MAX_LENGTH + 1)}) reject(value);
    }
    @Test public void rejectsWhitespaceControlCharactersAndClearlyInvalidInput() throws Exception {
        for (String value : new String[]{null, "", "AQ.", " ".repeat(30), ".".repeat(30), " fictitious-credential-value", "fictitious-credential-value ", "fictitious\r\ncredential-value", "fictitious\tcredential-value", "fictitious\0credential-value", "fictitious\u007fcredential-value", "fictitious-credencial-ñññ", "fictitious:credential-value", "fictitious\"credential-value", "fictitious=middle-credential"}) reject(value);
    }
    private void reject(String value) throws Exception {
        try { CredentialFormat.validate(value); fail("Invalid fixture accepted"); }
        catch (GeminiProtocol.Failure error) { assertEquals("KEY_FORMAT", error.code); assertEquals("KEY_FORMAT", error.getMessage()); }
    }
}
