package pe.edu.vallegrande.avsa.util;

import reactor.core.publisher.Mono;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

public final class SequenceNumberGenerator {

    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd");
    private static final int FIRST_SEQUENCE_NUMBER = 1;

    private SequenceNumberGenerator() {
    }

    public static Mono<String> generate(String pattern, Mono<Long> dailyCount) {
        String date = LocalDate.now().format(DATE_FORMAT);
        return dailyCount.map(count -> String.format(pattern, date, count + FIRST_SEQUENCE_NUMBER));
    }
}
