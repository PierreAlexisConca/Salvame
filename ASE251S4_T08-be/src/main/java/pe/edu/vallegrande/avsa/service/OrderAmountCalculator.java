package pe.edu.vallegrande.avsa.service;

import org.springframework.stereotype.Component;
import pe.edu.vallegrande.avsa.model.CustomerOrderDetail;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Component
public class OrderAmountCalculator {

    public static final BigDecimal ZERO_AMOUNT = BigDecimal.ZERO;

    private static final int IGV_PERCENTAGE = 18;
    private static final BigDecimal TAX_RATE = BigDecimal.valueOf(IGV_PERCENTAGE).movePointLeft(2);
    private static final int MONETARY_SCALE = 2;

    public Amounts calculate(BigDecimal subtotal) {
        BigDecimal tax = scale(subtotal.multiply(TAX_RATE));
        BigDecimal total = scale(subtotal.add(tax));
        return new Amounts(subtotal, tax, total);
    }

    public BigDecimal scale(BigDecimal amount) {
        return amount.setScale(MONETARY_SCALE, RoundingMode.HALF_UP);
    }

    public BigDecimal subtotal(List<CustomerOrderDetail> details) {
        return details.stream()
                .map(CustomerOrderDetail::getSubtotal)
                .reduce(ZERO_AMOUNT, BigDecimal::add);
    }

    public record Amounts(BigDecimal subtotal, BigDecimal tax, BigDecimal total) {
    }
}
