package pe.edu.vallegrande.avsa.util;

import com.itextpdf.io.font.constants.StandardFonts;
import com.itextpdf.kernel.colors.Color;
import com.itextpdf.kernel.colors.ColorConstants;
import com.itextpdf.kernel.colors.DeviceRgb;
import com.itextpdf.kernel.events.Event;
import com.itextpdf.kernel.events.IEventHandler;
import com.itextpdf.kernel.events.PdfDocumentEvent;
import com.itextpdf.kernel.font.PdfFont;
import com.itextpdf.kernel.font.PdfFontFactory;
import com.itextpdf.kernel.geom.PageSize;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfPage;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.kernel.pdf.canvas.PdfCanvas;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.borders.SolidBorder;
import com.itextpdf.layout.element.Cell;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import com.itextpdf.layout.properties.TextAlignment;
import com.itextpdf.layout.properties.UnitValue;
import com.itextpdf.layout.properties.VerticalAlignment;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

/* Landscape A4 keeps wide exports readable; the footer is a page event so it repeats on every page. */
public final class PdfUtils {

    private static final Color TITLE_COLOR = new DeviceRgb(31, 78, 121);
    private static final Color HEADER_BACKGROUND = new DeviceRgb(31, 78, 121);
    private static final Color ALT_ROW_BACKGROUND = new DeviceRgb(240, 244, 248);
    private static final SolidBorder CELL_BORDER = new SolidBorder(new DeviceRgb(205, 210, 215), 0.5f);
    private static final DateTimeFormatter TIMESTAMP = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final int HORIZONTAL_MARGIN = 36;
    private static final int TOP_MARGIN = 48;
    private static final int TITLE_SIZE = 16;
    private static final int METADATA_SIZE = 9;
    private static final int SPACER_FONT_SIZE = 4;
    private static final int CELL_FONT_SIZE = 8;
    private static final int HEADER_FONT_SIZE = 9;
    private static final int CELL_PADDING = 4;
    private static final int HEADER_PADDING = 5;
    private static final int FOOTER_FONT_SIZE = 8;
    private static final int FOOTER_Y = 20;
    private static final int FIRST_ROW = 0;
    private static final int FIRST_COLUMN = 0;
    private static final int ALTERNATE_ROW_MODULUS = 2;

    private PdfUtils() {
    }

    public static byte[] write(String title, String entityName, List<String> headers, List<List<String>> rows) {
        return renderWithIoHandling(title, entityName, headers, rows);
    }

    private static byte[] renderWithIoHandling(String title, String entityName, List<String> headers,
                                               List<List<String>> rows) {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        try {
            render(new PdfDocument(new PdfWriter(output)), title, entityName, headers, rows);
            return output.toByteArray();
        } catch (IOException error) {
            throw new UncheckedIOException("Could not generate the PDF file.", error);
        }
    }

    private static void render(PdfDocument pdf, String title, String entityName,
                               List<String> headers, List<List<String>> rows) throws IOException {
        HeaderFonts fonts = createFonts();
        Document document = createDocument(pdf);
        addHeader(document, title, entityName, rows.size(), fonts);
        document.add(buildTable(headers, rows, fonts.bold(), fonts.regular()));
        addFooter(pdf, fonts.regular());
        close(document);
    }

    private static HeaderFonts createFonts() throws IOException {
        return new HeaderFonts(
                PdfFontFactory.createFont(StandardFonts.HELVETICA_BOLD),
                PdfFontFactory.createFont(StandardFonts.HELVETICA));
    }

    private static void close(Document document) {
        document.close();
    }

    private static Document createDocument(PdfDocument pdf) {
        Document document = new Document(pdf, PageSize.A4.rotate());
        document.setMargins(HORIZONTAL_MARGIN, HORIZONTAL_MARGIN,
                TOP_MARGIN, HORIZONTAL_MARGIN);
        return document;
    }

    private static void addHeader(Document document, String title, String entityName,
                                  int recordCount, HeaderFonts fonts) {
        document.add(new Paragraph(title).setFont(fonts.bold())
                .setFontSize(TITLE_SIZE).setFontColor(TITLE_COLOR));
        document.add(new Paragraph("Entity: " + entityName
                        + "    Records: " + recordCount
                        + "    Generated: " + LocalDateTime.now().format(TIMESTAMP))
                .setFont(fonts.regular()).setFontSize(METADATA_SIZE).setFontColor(ColorConstants.GRAY));
        document.add(new Paragraph(" ").setFont(fonts.regular()).setFontSize(SPACER_FONT_SIZE));
    }

    private static Table buildTable(List<String> headers, List<List<String>> rows,
                                    PdfFont bold, PdfFont regular) {
        Table table = new Table(UnitValue.createPercentArray(headers.size())).useAllAvailableWidth();
        for (String header : headers) {
            table.addHeaderCell(headerCell(header, bold));
        }
        addBodyRows(table, headers, rows, regular);
        return table;
    }

    private static void addBodyRows(Table table, List<String> headers,
                                    List<List<String>> rows, PdfFont font) {
        for (int rowIndex = FIRST_ROW; rowIndex < rows.size(); rowIndex++) {
            List<String> row = rows.get(rowIndex);
            for (int column = FIRST_COLUMN; column < headers.size(); column++) {
                String value = column < row.size() && row.get(column) != null ? row.get(column) : "";
                boolean alternate = rowIndex % ALTERNATE_ROW_MODULUS == 1;
                table.addCell(bodyCell(value, font, alternate));
            }
        }
    }

    private static Cell headerCell(String text, PdfFont font) {
        Cell cell = new Cell()
                .add(new Paragraph(text).setFont(font)
                        .setFontSize(HEADER_FONT_SIZE).setFontColor(ColorConstants.WHITE))
                .setBackgroundColor(HEADER_BACKGROUND)
                .setTextAlignment(TextAlignment.CENTER)
                .setVerticalAlignment(VerticalAlignment.MIDDLE)
                .setPadding(HEADER_PADDING);
        cell.setBorder(CELL_BORDER);
        return cell;
    }

    private static Cell bodyCell(String text, PdfFont font, boolean alternate) {
        Cell cell = new Cell()
                .add(new Paragraph(text).setFont(font).setFontSize(CELL_FONT_SIZE))
                .setVerticalAlignment(VerticalAlignment.MIDDLE)
                .setPadding(CELL_PADDING);
        cell.setBorder(CELL_BORDER);
        if (alternate) {
            cell.setBackgroundColor(ALT_ROW_BACKGROUND);
        }
        return cell;
    }

    private static void addFooter(PdfDocument pdf, PdfFont font) {
        pdf.addEventHandler(PdfDocumentEvent.END_PAGE, new IEventHandler() {
            @Override
            public void handleEvent(Event event) {
                PdfDocumentEvent documentEvent = (PdfDocumentEvent) event;
                PdfDocument document = documentEvent.getDocument();
                PdfPage page = documentEvent.getPage();
                new PdfCanvas(page.newContentStreamAfter(), page.getResources(), document)
                        .beginText()
                        .setFontAndSize(font, FOOTER_FONT_SIZE)
                        .moveText(HORIZONTAL_MARGIN, FOOTER_Y)
                        .showText("Page " + document.getPageNumber(page)
                                + " of " + document.getNumberOfPages())
                        .endText()
                        .release();
            }
        });
    }

    private record HeaderFonts(PdfFont bold, PdfFont regular) {
    }
}
