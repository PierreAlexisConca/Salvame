package pe.edu.vallegrande.avsa.service.impl;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.Function;

final class ValueExtractor<T> {

    private final Map<String, Function<T, String>> extractors = new LinkedHashMap<>();

    ValueExtractor<T> text(String header, Function<T, String> getter) {
        return custom(header, entity -> {
            String value = getter.apply(entity);
            return value == null ? "" : value;
        });
    }

    ValueExtractor<T> number(String header, Function<T, ?> getter) {
        return custom(header, entity -> {
            Object value = getter.apply(entity);
            return value == null ? "" : String.valueOf(value);
        });
    }

    ValueExtractor<T> asBoolean(String header, Function<T, Boolean> getter) {
        return custom(header, entity -> Boolean.TRUE.equals(getter.apply(entity)) ? "true" : "false");
    }

    ValueExtractor<T> custom(String header, Function<T, String> extractor) {
        extractors.put(header, extractor);
        return this;
    }

    String value(T entity, String header) {
        Function<T, String> extractor = extractors.get(header);
        return extractor == null ? "" : extractor.apply(entity);
    }
}
