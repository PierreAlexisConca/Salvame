package pe.edu.vallegrande.avsa.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "customers")
public class Customer implements ImportableDocument {

    public static final String STATE_ACTIVE = "A";
    public static final String STATE_INACTIVE = "I";

    @Id
    private String id;

    private String code;

    private String businessName;

    private String taxId;

    private String documentType;

    private String documentNumber;

    private String country;

    private String city;

    private String address;

    private String phone;

    private String email;

    private String primaryContact;

    private String customerType;

    @Indexed(name = "idx_customers_state")
    private String state;

    private Boolean active;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime deletedAt;
    private LocalDateTime restoredAt;
}
