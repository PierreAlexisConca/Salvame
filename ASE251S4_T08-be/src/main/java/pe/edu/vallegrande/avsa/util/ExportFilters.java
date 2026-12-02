package pe.edu.vallegrande.avsa.util;

import java.time.LocalDate;
import java.time.LocalDateTime;

public final class ExportFilters {

    private ExportFilters() {
    }

    public static boolean inRange(LocalDateTime date, LocalDate from, LocalDate to) {
        if (from == null && to == null) {
            return true;
        }
        if (date == null) {
            return false;
        }
        LocalDate value = date.toLocalDate();
        if (from != null && value.isBefore(from)) {
            return false;
        }
        return to == null || !value.isAfter(to);
    }
}
