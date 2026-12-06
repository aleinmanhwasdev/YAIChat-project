package dev.genshinchat.personal;

enum ProviderId {
    GEMINI("gemini"), GROK("grok"), OPENAI("openai");

    final String id;
    ProviderId(String id) { this.id = id; }

    static ProviderId parse(String value) {
        for (ProviderId provider : values()) if (provider.id.equals(value)) return provider;
        throw new IllegalArgumentException();
    }
}
