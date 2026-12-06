package dev.genshinchat.personal;

import java.util.regex.Pattern;
import org.json.JSONObject;

final class StoreValues {
    private static final Pattern UUID = Pattern.compile("[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}");

    static String id(String value) {
        if (value == null || !UUID.matcher(value).matches()) throw new IllegalArgumentException();
        return value;
    }

    static String character(String value) {
        if ("varesa".equals(value) || "yae".equals(value) || "raiden".equals(value)) return value;
        return id(value);
    }

    static String text(JSONObject json, String field, int max, boolean empty) throws Exception {
        return text(json.getString(field), max, empty);
    }

    static String text(String value, int max, boolean empty) {
        if (value == null || value.length() > max || (!empty && value.trim().isEmpty())) throw new IllegalArgumentException();
        return value;
    }

    static String choice(String value, String... options) {
        for (String option : options) if (option.equals(value)) return option;
        throw new IllegalArgumentException();
    }

    static String date(JSONObject json, String field) throws Exception {
        String value = text(json, field, 40, false);
        // V1 and browser use ISO 8601 UTC. Fixed-width to preserve index order.
        if (!value.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\\.[0-9]{3}Z"))
            throw new IllegalArgumentException();
        java.text.SimpleDateFormat format = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", java.util.Locale.ROOT);
        format.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
        format.setLenient(false);
        format.parse(value);
        return value;
    }
}
