package dev.genshinchat.personal;

/** Local resource/header safety policy, not a claim that Google accepts a credential. */
final class CredentialFormat {
    static final int MAX_LENGTH = 4096;
    static void validate(String value) throws GeminiProtocol.Failure {
        // Opaque token68-like alphabet, including dots and optional base64 padding. No prefix rule.
        // Never trim or rewrite credentials. Reject spaces, control characters and non-ASCII input.
        if (value == null || value.length() < 20 || value.length() > MAX_LENGTH
            || !value.matches("[A-Za-z0-9._~+/-]+={0,2}") || !value.matches(".*[A-Za-z0-9].*")) {
            throw new GeminiProtocol.Failure("KEY_FORMAT");
        }
    }
}
