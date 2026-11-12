package dev.genshinchat.personal;
/** Fake vault for testing the REAL GeminiClient. No Keystore claims are made by this harness. */
final class CredentialVault {
    private String key;
    static Exception readFailure;
    void save(String value) throws GeminiProtocol.Failure { CredentialFormat.validate(value); key = value; }
    void delete() { key = null; }
    String get() throws Exception { if (readFailure != null) throw readFailure; if (key == null) throw new GeminiProtocol.Failure("NO_KEY"); return key; }
}
