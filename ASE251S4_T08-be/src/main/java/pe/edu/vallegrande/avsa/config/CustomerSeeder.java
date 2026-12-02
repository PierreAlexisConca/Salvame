package pe.edu.vallegrande.avsa.config;

import org.springframework.stereotype.Component;
import pe.edu.vallegrande.avsa.model.Customer;
import pe.edu.vallegrande.avsa.repository.mongo.CustomerRepository;

import java.time.LocalDateTime;
import java.util.List;

@Component
public class CustomerSeeder extends AbstractCatalogSeeder<Customer> {

    public CustomerSeeder(CustomerRepository repository) {
        super(repository, "customer");
    }

    @Override
    protected List<Customer> fixtures() {
        return List.of(valleyGreenAgribusiness(), sunFruits(), johnPerez());
    }

    private Customer valleyGreenAgribusiness() {
        return Customer.builder()
                .code("CLI-001")
                .businessName("Agroindustrias Valle Verde S.A.C.")
                .taxId("20123456789")
                .documentType("RUC")
                .documentNumber("20123456789")
                .country("Perú")
                .city("Ica")
                .address("Av. Los Viñedos 123")
                .phone("956123456")
                .email("agrovalleverde@example.com")
                .primaryContact("Ing. Carlos Ramírez")
                .customerType("Empresa")
                .state(Customer.STATE_ACTIVE)
                .active(true)
                .createdAt(LocalDateTime.now())
                .build();
    }

    private Customer sunFruits() {
        return Customer.builder()
                .code("CLI-002")
                .businessName("Frutos del Sol E.I.R.L.")
                .taxId("20567890123")
                .documentType("RUC")
                .documentNumber("20567890123")
                .country("Perú")
                .city("Lima")
                .address("Jr. Los Olivos 456")
                .phone("987654321")
                .email("frutosdelsol@example.com")
                .primaryContact("Sra. Lucía Torres")
                .customerType("Empresa")
                .state(Customer.STATE_ACTIVE)
                .active(true)
                .createdAt(LocalDateTime.now())
                .build();
    }

    private Customer johnPerez() {
        return Customer.builder()
                .code("CLI-003")
                .businessName("Juan Pérez Gómez")
                .taxId("45678901")
                .documentType("DNI")
                .documentNumber("45678901")
                .country("Perú")
                .city("Arequipa")
                .address("Calle El Mirador 789")
                .phone("999888777")
                .email("juan.perez@example.com")
                .primaryContact("Juan Pérez Gómez")
                .customerType("Natural")
                .state(Customer.STATE_ACTIVE)
                .active(true)
                .createdAt(LocalDateTime.now())
                .build();
    }
}
