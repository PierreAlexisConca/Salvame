package pe.edu.vallegrande.avsa.util;

import com.opencsv.CSVReader;
import com.opencsv.CSVReaderBuilder;
import com.opencsv.CSVWriter;
import com.opencsv.exceptions.CsvException;
import pe.edu.vallegrande.avsa.exception.FileFormatException;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.StringReader;
import java.io.StringWriter;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/*
 * Reads and writes CSV with OpenCSV. Exports prepend a UTF-8 BOM so Excel keeps
 * accented characters when the file is opened with a double click.
 */
public final class CsvUtils {

    private static final byte[] UTF8_BOM = {(byte) 0xEF, (byte) 0xBB, (byte) 0xBF};
    private static final char BOM_CHARACTER = '\uFEFF';
    private static final int FIRST_COLUMN = 0;
    private static final int HEADER_ROW = 0;
    private static final int FIRST_DATA_ROW = 1;
    private static final boolean APPLY_QUOTES_TO_ALL = false;

    private CsvUtils() {
    }

    public static byte[] write(List<String> headers, List<List<String>> rows) {
        try (StringWriter buffer = new StringWriter();
             CSVWriter writer = new CSVWriter(buffer)) {

            writer.writeNext(headers.toArray(new String[0]), APPLY_QUOTES_TO_ALL);
            for (List<String> row : rows) {
                writer.writeNext(normalizeRow(row, headers), APPLY_QUOTES_TO_ALL);
            }
            writer.flush();

            ByteArrayOutputStream output = new ByteArrayOutputStream();
            output.write(UTF8_BOM);
            output.write(buffer.toString().getBytes(StandardCharsets.UTF_8));
            return output.toByteArray();
        } catch (IOException error) {
            throw new UncheckedIOException("Could not generate the CSV file.", error);
        }
    }

    private static String[] normalizeRow(List<String> row, List<String> headers) {
        String[] values = new String[headers.size()];
        for (int column = FIRST_COLUMN; column < headers.size(); column++) {
            values[column] = TabularDataExtractor.cellAt(row, column);
        }
        return values;
    }

    public static List<Map<String, String>> read(byte[] content) {
        if (content == null || content.length == 0) {
            throw new FileFormatException("The CSV file is empty.");
        }

        try (CSVReader reader = new CSVReaderBuilder(new StringReader(stripBom(content))).build()) {
            List<String[]> allRows = reader.readAll();
            if (allRows.isEmpty()) {
                return List.of();
            }

            List<String> headers = TabularDataExtractor.normalizeHeaders(allRows.get(HEADER_ROW));
            List<Map<String, String>> records = new ArrayList<>();
            for (int index = FIRST_DATA_ROW; index < allRows.size(); index++) {
                Map<String, String> row = TabularDataExtractor.toRow(allRows.get(index), headers);
                if (!row.isEmpty()) {
                    records.add(row);
                }
            }
            return records;
        } catch (IOException error) {
            throw new FileFormatException("Could not read the CSV file.", error);
        } catch (CsvException error) {
            throw new FileFormatException("Could not read the CSV file: " + error.getMessage(), error);
        }
    }

    private static String stripBom(byte[] content) {
        String text = new String(content, StandardCharsets.UTF_8);
        if (!text.isEmpty() && text.charAt(FIRST_COLUMN) == BOM_CHARACTER) {
            return text.substring(FIRST_DATA_ROW);
        }
        return text;
    }
}
