package pe.edu.vallegrande.avsa.exception;

public class RowImportException extends RuntimeException {

    private final int rowNumber;

    public RowImportException(int rowNumber, String message, Throwable cause) {
        super("Row " + rowNumber + ": " + message, cause);
        this.rowNumber = rowNumber;
    }

    public int getRowNumber() {
        return rowNumber;
    }
}
