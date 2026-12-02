package pe.edu.vallegrande.avsa.config;

import org.springframework.stereotype.Component;
import pe.edu.vallegrande.avsa.model.Product;
import pe.edu.vallegrande.avsa.repository.mongo.ProductRepository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Component
public class ProductSeeder extends AbstractCatalogSeeder<Product> {

    private static final int FOLIA_X_INITIAL_STOCK = 100;
    private static final int FOLIA_X_MINIMUM_STOCK = 10;
    private static final int CUPRO_Z_INITIAL_STOCK = 50;
    private static final int CUPRO_Z_MINIMUM_STOCK = 5;
    private static final int ROOT_PLUS_INITIAL_STOCK = 30;
    private static final int ROOT_PLUS_MINIMUM_STOCK = 5;

    public ProductSeeder(ProductRepository repository) {
        super(repository, "product");
    }

    @Override
    protected List<Product> fixtures() {
        return List.of(foliaX(), cuproZ(), rootPlus());
    }

    private Product foliaX() {
        return Product.builder()
                .code("PROD-001")
                .name("Fertilizante Folia-X")
                .description("Fertilizante líquido concentrado para frutos")
                .category("Fertilizantes")
                .unitMeasure("Litros")
                .unitPrice(new BigDecimal("45.50"))
                .currentStock(FOLIA_X_INITIAL_STOCK)
                .minimumStock(FOLIA_X_MINIMUM_STOCK)
                .origin("Nacional")
                .active(true)
                .createdAt(LocalDateTime.now())
                .build();
    }

    private Product cuproZ() {
        return Product.builder()
                .code("PROD-002")
                .name("Fungicida Cupro-Z")
                .description("Fungicida cúprico sistémico preventivo")
                .category("Fungicidas")
                .unitMeasure("Kilogramos")
                .unitPrice(new BigDecimal("78.00"))
                .currentStock(CUPRO_Z_INITIAL_STOCK)
                .minimumStock(CUPRO_Z_MINIMUM_STOCK)
                .origin("Importado")
                .active(true)
                .createdAt(LocalDateTime.now())
                .build();
    }

    private Product rootPlus() {
        return Product.builder()
                .code("PROD-003")
                .name("Bio-Estimulante Raíz-Plus")
                .description("Enraizante orgánico rico en aminoácidos")
                .category("Bioestimulantes")
                .unitMeasure("Litros")
                .unitPrice(new BigDecimal("120.00"))
                .currentStock(ROOT_PLUS_INITIAL_STOCK)
                .minimumStock(ROOT_PLUS_MINIMUM_STOCK)
                .origin("Nacional")
                .active(true)
                .createdAt(LocalDateTime.now())
                .build();
    }
}
