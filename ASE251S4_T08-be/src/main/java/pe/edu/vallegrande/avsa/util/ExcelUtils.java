package pe.edu.vallegrande.avsa.util;

import org.apache.poi.ss.usermodel.BorderStyle;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.DateUtil;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.HorizontalAlignment;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import pe.edu.vallegrande.avsa.exception.FileFormatException;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.Map;

/*
 * Reads and writes .xlsx files with Apache POI. Column widths are computed manually
 * because autoSizeColumn depends on AWT, which is unavailable in headless containers.
 */
public final class ExcelUtils {

    private static final int FIRST_COLUMN = 0;
    private static final int HEADER_ROW_INDEX = 0;
    private static final int FIRST_DATA_ROW_INDEX = 1;
    private static final int FIRST_SHEET_INDEX = 0;
    private static final int MAX_COLUMN_WIDTH = 40;
    private static final int COLUMN_WIDTH_PADDING = 4;
    private static final int MIN_COLUMN_WIDTH = 12;
    private static final int POI_UNITS_PER_CHARACTER = 256;

    private ExcelUtils() {
    }

    public static byte[] write(String sheetName, List<String> headers, List<List<String>> rows) {
        try (Workbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {

            Sheet sheet = workbook.createSheet(sheetName);
            CellStyle headerStyle = headerStyle(workbook);
            int[] widths = writeHeader(sheet, headers, headerStyle);
            writeRows(sheet, headers, rows, widths);
            applyColumnWidths(sheet, widths);
            sheet.createFreezePane(FIRST_COLUMN, FIRST_DATA_ROW_INDEX);

            workbook.write(output);
            return output.toByteArray();
        } catch (IOException error) {
            throw new UncheckedIOException("Could not generate the Excel file.", error);
        }
    }

    private static int[] writeHeader(Sheet sheet, List<String> headers, CellStyle style) {
        Row headerRow = sheet.createRow(HEADER_ROW_INDEX);
        int[] widths = new int[headers.size()];
        for (int column = FIRST_COLUMN; column < headers.size(); column++) {
            String header = headers.get(column);
            Cell cell = headerRow.createCell(column);
            cell.setCellValue(header);
            cell.setCellStyle(style);
            widths[column] = header.length();
        }
        return widths;
    }

    private static void writeRows(Sheet sheet, List<String> headers,
                                  List<List<String>> rows, int[] widths) {
        int rowIndex = FIRST_DATA_ROW_INDEX;
        for (List<String> values : rows) {
            Row row = sheet.createRow(rowIndex++);
            for (int column = FIRST_COLUMN; column < headers.size(); column++) {
                String value = TabularDataExtractor.cellAt(values, column);
                row.createCell(column).setCellValue(value);
                widths[column] = Math.max(widths[column], value.length());
            }
        }
    }

    private static void applyColumnWidths(Sheet sheet, int[] widths) {
        for (int column = FIRST_COLUMN; column < widths.length; column++) {
            sheet.setColumnWidth(column, columnWidth(widths[column]));
        }
    }

    public static List<Map<String, String>> read(byte[] content) {
        if (content == null || content.length == 0) {
            throw new FileFormatException("The Excel file is empty.");
        }

        DataFormatter formatter = new DataFormatter();
        try (Workbook workbook = WorkbookFactory.create(new ByteArrayInputStream(content))) {
            Sheet sheet = workbook.getSheetAt(FIRST_SHEET_INDEX);
            Iterator<Row> iterator = sheet.iterator();
            if (!iterator.hasNext()) {
                return List.of();
            }

            List<String> headers = normalizeHeaders(iterator.next(), formatter);
            List<Map<String, String>> records = new ArrayList<>();
            while (iterator.hasNext()) {
                Map<String, String> row = toRow(iterator.next(), headers, formatter);
                if (!row.isEmpty()) {
                    records.add(row);
                }
            }
            return records;
        } catch (IOException | RuntimeException error) {
            throw new FileFormatException(
                    "Could not read the Excel file. Verify that it is a valid .xlsx file.", error);
        }
    }

    private static List<String> normalizeHeaders(Row headerRow, DataFormatter formatter) {
        String[] cells = new String[headerRow.getLastCellNum()];
        for (int column = FIRST_COLUMN; column < cells.length; column++) {
            cells[column] = readCell(headerRow.getCell(column), formatter);
        }
        return TabularDataExtractor.normalizeHeaders(cells);
    }

    private static Map<String, String> toRow(Row row, List<String> headers, DataFormatter formatter) {
        String[] cells = new String[headers.size()];
        for (int column = FIRST_COLUMN; column < cells.length; column++) {
            cells[column] = readCell(row.getCell(column), formatter);
        }
        return TabularDataExtractor.toRow(cells, headers);
    }

    private static String readCell(Cell cell, DataFormatter formatter) {
        if (cell == null) {
            return "";
        }
        if (cell.getCellType() == CellType.NUMERIC && DateUtil.isCellDateFormatted(cell)) {
            return cell.getLocalDateTimeCellValue().toLocalDate().toString();
        }
        return formatter.formatCellValue(cell).trim();
    }

    private static int columnWidth(int longestValue) {
        int characters = Math.min(Math.max(longestValue + COLUMN_WIDTH_PADDING, MIN_COLUMN_WIDTH),
                MAX_COLUMN_WIDTH);
        return characters * POI_UNITS_PER_CHARACTER;
    }

    private static CellStyle headerStyle(Workbook workbook) {
        Font font = workbook.createFont();
        font.setBold(true);
        font.setColor(IndexedColors.WHITE.getIndex());

        CellStyle style = workbook.createCellStyle();
        style.setFont(font);
        style.setFillForegroundColor(IndexedColors.DARK_BLUE.getIndex());
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        style.setAlignment(HorizontalAlignment.CENTER);
        style.setBorderBottom(BorderStyle.THIN);
        style.setBorderTop(BorderStyle.THIN);
        style.setBorderLeft(BorderStyle.THIN);
        style.setBorderRight(BorderStyle.THIN);
        return style;
    }
}
