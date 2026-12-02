package pe.edu.vallegrande.avsa.config;

import org.springframework.stereotype.Component;
import pe.edu.vallegrande.avsa.model.Agrochemical;
import pe.edu.vallegrande.avsa.model.Agrochemical.AgrochemicalCategory;
import pe.edu.vallegrande.avsa.repository.mongo.AgrochemicalRepository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Component
public class AgrochemicalSeeder extends AbstractCatalogSeeder<Agrochemical> {

    private static final int ROUNDUP_MAX_WAITING_PERIOD_DAYS = 15;
    private static final int KARATE_ZEON_WAITING_PERIOD_DAYS = 21;
    private static final int SCORE_FUNGICIDE_WAITING_PERIOD_DAYS = 14;
    private static final LocalDate ROUNDUP_MAX_EXPIRY_DATE = LocalDate.of(2026, 12, 31);
    private static final BigDecimal ROUNDUP_MAX_DOSE = new BigDecimal("2.5");
    private static final LocalDate KARATE_ZEON_EXPIRY_DATE = LocalDate.of(2027, 6, 30);
    private static final BigDecimal KARATE_ZEON_DOSE = new BigDecimal("1.5");
    private static final LocalDate SCORE_FUNGICIDE_EXPIRY_DATE = LocalDate.of(2026, 9, 15);
    private static final BigDecimal SCORE_FUNGICIDE_DOSE = new BigDecimal("0.5");

    public AgrochemicalSeeder(AgrochemicalRepository repository) {
        super(repository, "agrochemical");
    }

    @Override
    protected List<Agrochemical> fixtures() {
        return List.of(roundupMax(), karateZeon(), scoreFungicide());
    }

    private Agrochemical roundupMax() {
        return Agrochemical.builder()
                .commercialName("Roundup Max")
                .activeIngredient("Glifosato 74.7%")
                .category(AgrochemicalCategory.HERBICIDE)
                .senasaRegistrationNumber("SEN-2024-001")
                .registrationExpiry(ROUNDUP_MAX_EXPIRY_DATE)
                .maxDose(ROUNDUP_MAX_DOSE)
                .waitingPeriodDays(ROUNDUP_MAX_WAITING_PERIOD_DAYS)
                .manufacturer("Bayer CropScience")
                .active(true)
                .createdAt(LocalDateTime.now())
                .build();
    }

    private Agrochemical karateZeon() {
        return Agrochemical.builder()
                .commercialName("Karate Zeon")
                .activeIngredient("Lambda-Cialotrina 5%")
                .category(AgrochemicalCategory.INSECTICIDE)
                .senasaRegistrationNumber("SEN-2024-002")
                .registrationExpiry(KARATE_ZEON_EXPIRY_DATE)
                .maxDose(KARATE_ZEON_DOSE)
                .waitingPeriodDays(KARATE_ZEON_WAITING_PERIOD_DAYS)
                .manufacturer("Syngenta")
                .active(true)
                .createdAt(LocalDateTime.now())
                .build();
    }

    private Agrochemical scoreFungicide() {
        return Agrochemical.builder()
                .commercialName("Score 250 EC")
                .activeIngredient("Difenoconazol 25%")
                .category(AgrochemicalCategory.FUNGICIDE)
                .senasaRegistrationNumber("SEN-2024-003")
                .registrationExpiry(SCORE_FUNGICIDE_EXPIRY_DATE)
                .maxDose(SCORE_FUNGICIDE_DOSE)
                .waitingPeriodDays(SCORE_FUNGICIDE_WAITING_PERIOD_DAYS)
                .manufacturer("Syngenta")
                .active(true)
                .createdAt(LocalDateTime.now())
                .build();
    }
}
