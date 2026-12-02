package pe.edu.vallegrande.avsa.util;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class TabularDataExtractor {

    private static final int FIRST_COLUMN = 0;
    private static final String EMPTY = "";

    private TabularDataExtractor() {
    }

    public static List<String> normalizeHeaders(String[] rawHeaders) {
        List<String> headers = new ArrayList<>();
        for (String header : rawHeaders) {
            headers.add(header == null ? EMPTY : header.trim());
        }
        return headers;
    }

    public static Map<String, String> toRow(String[] cells, List<String> headers) {
        Map<String, String> row = new LinkedHashMap<>();
        boolean hasData = false;
        for (int column = FIRST_COLUMN; column < headers.size(); column++) {
            String header = headers.get(column);
            if (header.isEmpty()) {
                continue;
            }
            String value = cellAt(cells, column);
            hasData |= !value.isBlank();
            row.put(header, value);
        }
        return hasData ? row : Map.of();
    }

    public static String cellAt(String[] cells, int index) {
        if (index < FIRST_COLUMN || index >= cells.length || cells[index] == null) {
            return EMPTY;
        }
        return cells[index].trim();
    }

    public static String cellAt(List<String> cells, int index) {
        if (index < FIRST_COLUMN || index >= cells.size() || cells.get(index) == null) {
            return EMPTY;
        }
        return cells.get(index);
    }
}
