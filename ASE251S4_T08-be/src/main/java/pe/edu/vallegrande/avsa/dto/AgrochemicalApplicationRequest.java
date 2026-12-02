package pe.edu.vallegrande.avsa.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class AgrochemicalApplicationRequest {
    
    @NotBlank(message = "Field name is required")
    private String fieldName;
    
    @NotNull(message = "Area in hectares is required")
    @DecimalMin(value = "0.01", message = "Area must be greater than 0")
    private BigDecimal areaHectares;
    
    @NotNull(message = "Application date is required")
    @JsonFormat(pattern = "dd/MM/yyyy")
    private LocalDate applicationDate;
    
    @NotBlank(message = "Responsible person is required")
    private String responsible;
    
    @DecimalMin(value = "0.0", message = "Temperature must be non-negative")
    private BigDecimal temperatureCelsius;
    
    @DecimalMin(value = "0.0", message = "Humidity must be non-negative")
    @DecimalMax(value = "100.0", message = "Humidity cannot exceed 100%")
    private BigDecimal humidityPercentage;
    
    private String windConditions;
    private String remarks;
    
    @NotNull(message = "Details list is required")
    @Size(min = 1, message = "At least one detail line is required")
    private List<AgrochemicalApplicationDetailRequest> details;
}
