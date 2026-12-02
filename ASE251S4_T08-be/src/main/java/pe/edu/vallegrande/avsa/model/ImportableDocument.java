package pe.edu.vallegrande.avsa.model;

import java.time.LocalDateTime;

public interface ImportableDocument {

    void setId(String id);

    void setUpdatedAt(LocalDateTime timestamp);

    void setDeletedAt(LocalDateTime timestamp);

    void setRestoredAt(LocalDateTime timestamp);
}
