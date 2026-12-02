package pe.edu.vallegrande.avsa.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import pe.edu.vallegrande.avsa.exception.ValidationException;
import pe.edu.vallegrande.avsa.model.Customer;
import pe.edu.vallegrande.avsa.repository.mongo.CustomerRepository;
import pe.edu.vallegrande.avsa.service.CustomerTransferService;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class CustomerTransferServiceImpl extends AbstractTransferServiceImpl<Customer>
        implements CustomerTransferService {

    private static final List<String> HEADERS = List.of(
            "id", "code", "businessName", "taxId", "documentType", "documentNumber", "country", "city",
            "address", "phone", "email", "primaryContact", "customerType", "state", "active");

    private static final ValueExtractor<Customer> VALUES = new ValueExtractor<Customer>()
            .text("id", Customer::getId)
            .text("code", Customer::getCode)
            .text("businessName", Customer::getBusinessName)
            .text("taxId", Customer::getTaxId)
            .text("documentType", Customer::getDocumentType)
            .text("documentNumber", Customer::getDocumentNumber)
            .text("country", Customer::getCountry)
            .text("city", Customer::getCity)
            .text("address", Customer::getAddress)
            .text("phone", Customer::getPhone)
            .text("email", Customer::getEmail)
            .text("primaryContact", Customer::getPrimaryContact)
            .text("customerType", Customer::getCustomerType)
            .text("state", Customer::getState)
            .asBoolean("active", Customer::getActive);

    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");

    private final CustomerRepository repository;

    @Override
    protected CustomerRepository repository() {
        return repository;
    }

    @Override
    protected String entityName() {
        return "customers";
    }

    @Override
    protected List<String> headers() {
        return HEADERS;
    }

    @Override
    protected String value(Customer customer, String header) {
        return VALUES.value(customer, header);
    }

    @Override
    protected Customer fromRow(Map<String, String> row, int rowNumber) {
        Customer customer = new Customer();
        customer.setCode(optional(row, "code"));
        customer.setBusinessName(required(row, "businessName"));
        customer.setTaxId(optional(row, "taxId"));
        customer.setDocumentType(optional(row, "documentType"));
        customer.setDocumentNumber(optional(row, "documentNumber"));
        customer.setCountry(optional(row, "country"));
        customer.setCity(optional(row, "city"));
        customer.setAddress(optional(row, "address"));
        customer.setPhone(optional(row, "phone"));
        customer.setEmail(parseEmail(optional(row, "email")));
        customer.setPrimaryContact(optional(row, "primaryContact"));
        customer.setCustomerType(optional(row, "customerType"));

        boolean active = resolveActive(optional(row, "active"), optional(row, "state"));
        customer.setActive(active);
        customer.setState(active ? Customer.STATE_ACTIVE : Customer.STATE_INACTIVE);
        customer.setCreatedAt(now());
        return customer;
    }

    private boolean resolveActive(String activeValue, String stateValue) {
        if (activeValue != null) {
            return parseBoolean(activeValue, Boolean.TRUE);
        }
        if (stateValue != null) {
            String state = stateValue.trim().toUpperCase(Locale.ROOT);
            if (state.equals(Customer.STATE_ACTIVE) || state.equals(Customer.STATE_INACTIVE)) {
                return state.equals(Customer.STATE_ACTIVE);
            }
            throw new ValidationException("The field 'state' must be '"
                    + Customer.STATE_ACTIVE + "' (active) or '" + Customer.STATE_INACTIVE
                    + "' (inactive). Value: " + stateValue);
        }
        return true;
    }

    private String parseEmail(String value) {
        if (value == null) {
            return null;
        }
        if (!EMAIL.matcher(value).matches()) {
            throw new ValidationException("The field 'email' is invalid. Value: " + value);
        }
        return value;
    }
}
