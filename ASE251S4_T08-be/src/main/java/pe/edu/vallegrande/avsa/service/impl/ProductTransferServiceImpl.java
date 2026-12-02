package pe.edu.vallegrande.avsa.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import pe.edu.vallegrande.avsa.model.Product;
import pe.edu.vallegrande.avsa.repository.mongo.ProductRepository;
import pe.edu.vallegrande.avsa.service.ProductTransferService;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ProductTransferServiceImpl extends AbstractTransferServiceImpl<Product>
        implements ProductTransferService {

    private static final List<String> HEADERS = List.of(
            "id", "code", "name", "category", "description", "unitMeasure", "unitPrice",
            "currentStock", "minimumStock", "origin", "active");

    private static final ValueExtractor<Product> VALUES = new ValueExtractor<Product>()
            .text("id", Product::getId)
            .text("code", Product::getCode)
            .text("name", Product::getName)
            .text("category", Product::getCategory)
            .text("description", Product::getDescription)
            .text("unitMeasure", Product::getUnitMeasure)
            .custom("unitPrice", product -> product.getUnitPrice() == null
                    ? "" : product.getUnitPrice().toPlainString())
            .number("currentStock", Product::getCurrentStock)
            .number("minimumStock", Product::getMinimumStock)
            .text("origin", Product::getOrigin)
            .asBoolean("active", Product::getActive);

    private final ProductRepository repository;

    @Override
    protected ProductRepository repository() {
        return repository;
    }

    @Override
    protected String entityName() {
        return "products";
    }

    @Override
    protected List<String> headers() {
        return HEADERS;
    }

    @Override
    protected String value(Product product, String header) {
        return VALUES.value(product, header);
    }

    @Override
    protected Product fromRow(Map<String, String> row, int rowNumber) {
        Product product = new Product();
        product.setCode(optional(row, "code"));
        product.setName(required(row, "name"));
        product.setCategory(optional(row, "category"));
        product.setDescription(optional(row, "description"));
        product.setUnitMeasure(optional(row, "unitMeasure"));
        product.setUnitPrice(parseDecimal(optional(row, "unitPrice"), "unitPrice"));
        product.setCurrentStock(parseInteger(optional(row, "currentStock"), "currentStock", 0));
        product.setMinimumStock(parseInteger(optional(row, "minimumStock"), "minimumStock", 0));
        product.setOrigin(optional(row, "origin"));
        product.setActive(parseBoolean(optional(row, "active"), Boolean.TRUE));
        product.setCreatedAt(now());
        return product;
    }

}
