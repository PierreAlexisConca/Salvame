package pe.edu.vallegrande.avsa.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class ImportResult {

    private String entity;
    private String format;
    private int totalRows;
    private int imported;
    private int failed;
    private boolean success;
    private List<ImportRowError> errors = new ArrayList<>();

    public void imported() {
        this.imported++;
    }

    public void failed(int row, String message) {
        this.failed++;
        this.errors.add(new ImportRowError(row, message));
    }
}
