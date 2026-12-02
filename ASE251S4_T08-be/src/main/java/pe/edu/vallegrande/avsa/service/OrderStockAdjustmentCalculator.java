package pe.edu.vallegrande.avsa.service;

import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.Map;

@Component
public class OrderStockAdjustmentCalculator {

    private static final int NO_QUANTITY = 0;

    public Adjustments calculate(Map<String, Integer> previousQuantity,
                                 Map<String, Integer> newQuantity) {
        Map<String, Integer> toDecrease = new LinkedHashMap<>();
        Map<String, Integer> toRestore = new LinkedHashMap<>();
        Map<String, Integer> products = new LinkedHashMap<>(previousQuantity);
        products.putAll(newQuantity);

        products.forEach((productId, ignored) -> {
            int previous = previousQuantity.getOrDefault(productId, NO_QUANTITY);
            int newValue = newQuantity.getOrDefault(productId, NO_QUANTITY);
            int delta = newValue - previous;
            if (delta > NO_QUANTITY) {
                toDecrease.put(productId, delta);
            } else if (delta < NO_QUANTITY) {
                toRestore.put(productId, -delta);
            }
        });
        return new Adjustments(toDecrease, toRestore);
    }

    public Map<String, Integer> merge(Map<String, Integer> decrease,
                                      Map<String, Integer> restoration) {
        Map<String, Integer> merged = new LinkedHashMap<>(decrease);
        restoration.forEach(merged::put);
        return merged;
    }

    public record Adjustments(Map<String, Integer> toDecrease,
                              Map<String, Integer> toRestore) {
    }
}
