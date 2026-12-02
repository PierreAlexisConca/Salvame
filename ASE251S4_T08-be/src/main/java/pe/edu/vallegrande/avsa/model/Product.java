package pe.edu.vallegrande.avsa.model;

import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Document(collection = "products")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@SuppressWarnings({"null", "unused"})
public class Product implements ImportableDocument {

    private static final int DEFAULT_STOCK = 0;

    @Id
    private String id;

    private String code;

    private String name;

    @Indexed(name = "idx_products_category")
    private String category;

    private String description;

    private String unitMeasure;

    private BigDecimal unitPrice;

    @Builder.Default
    private Integer currentStock = DEFAULT_STOCK;

    @Builder.Default
    private Integer minimumStock = DEFAULT_STOCK;

    private String origin;

    @Indexed(name = "idx_products_active")
    @Builder.Default
    private Boolean active = true;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime deletedAt;
    private LocalDateTime restoredAt;

}
