package pe.edu.vallegrande.avsa.exception;

/* Raised when an entity is in a state that does not allow the requested operation. */
public class InvalidStateException extends BusinessRuleException {

    public InvalidStateException(String message) {
        super(message);
    }
}
