package pe.edu.vallegrande.avsa.exception;

public class FileFormatException extends ValidationException {

    public FileFormatException(String message) {
        super(message);
    }

    public FileFormatException(String message, Throwable cause) {
        super(message, cause);
    }
}
