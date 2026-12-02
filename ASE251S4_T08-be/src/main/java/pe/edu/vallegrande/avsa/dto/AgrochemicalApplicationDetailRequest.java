package pe.edu.vallegrande.avsa.dto;

import lombok.Data;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;

@Data
public class AgrochemicalApplicationDetailRequest {
    
    @NotBlank(message = "Agrochemical ID is required")
    private String agrochemicalId;
    
    @NotNull(message = "Applied dose is required")
    @DecimalMin(value = "0.01", message = "Applied dose must be greater than 0")
    private BigDecimal appliedDose;
    
    @NotBlank(message = "Unit of measure is required (e.g., L/ha, kg/ha)")
    private String unitMeasure;
    
    @NotNull(message = "Treated area in hectares is required")
    @DecimalMin(value = "0.01", message = "Treated area must be greater than 0")
    private BigDecimal treatedAreaHectares;
    
    private String remark;
}
