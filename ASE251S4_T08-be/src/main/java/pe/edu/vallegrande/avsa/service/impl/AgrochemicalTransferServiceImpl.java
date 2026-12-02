package pe.edu.vallegrande.avsa.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import pe.edu.vallegrande.avsa.exception.ValidationException;
import pe.edu.vallegrande.avsa.model.Agrochemical;
import pe.edu.vallegrande.avsa.model.Agrochemical.AgrochemicalCategory;
import pe.edu.vallegrande.avsa.repository.mongo.AgrochemicalRepository;
import pe.edu.vallegrande.avsa.service.AgrochemicalTransferService;

import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AgrochemicalTransferServiceImpl extends AbstractTransferServiceImpl<Agrochemical>
        implements AgrochemicalTransferService {

    private static final List<String> HEADERS = List.of(
            "id", "commercialName", "activeIngredient", "category", "senasaRegistrationNumber",
            "registrationExpiry", "maxDose", "waitingPeriodDays", "manufacturer", "active");

    private static final ValueExtractor<Agrochemical> VALUES = new ValueExtractor<Agrochemical>()
            .text("id", Agrochemical::getId)
            .text("commercialName", Agrochemical::getCommercialName)
            .text("activeIngredient", Agrochemical::getActiveIngredient)
            .custom("category", item -> item.getCategory() == null ? "" : item.getCategory().name())
            .text("senasaRegistrationNumber", Agrochemical::getSenasaRegistrationNumber)
            .custom("registrationExpiry", item -> item.getRegistrationExpiry() == null
                    ? "" : item.getRegistrationExpiry().toString())
            .custom("maxDose", item -> item.getMaxDose() == null ? "" : item.getMaxDose().toPlainString())
            .number("waitingPeriodDays", Agrochemical::getWaitingPeriodDays)
            .text("manufacturer", Agrochemical::getManufacturer)
            .asBoolean("active", Agrochemical::getActive);

    private final AgrochemicalRepository repository;

    @Override
    protected AgrochemicalRepository repository() {
        return repository;
    }

    @Override
    protected String entityName() {
        return "agrochemicals";
    }

    @Override
    protected List<String> headers() {
        return HEADERS;
    }

    @Override
    protected String value(Agrochemical agrochemical, String header) {
        return VALUES.value(agrochemical, header);
    }

    @Override
    protected Agrochemical fromRow(Map<String, String> row, int rowNumber) {
        Agrochemical agrochemical = new Agrochemical();
        agrochemical.setCommercialName(required(row, "commercialName"));
        agrochemical.setActiveIngredient(required(row, "activeIngredient"));
        agrochemical.setCategory(parseCategory(required(row, "category")));
        agrochemical.setSenasaRegistrationNumber(optional(row, "senasaRegistrationNumber"));
        agrochemical.setRegistrationExpiry(parseDate(optional(row, "registrationExpiry"), "registrationExpiry"));
        agrochemical.setMaxDose(parseDecimal(optional(row, "maxDose"), "maxDose"));
        agrochemical.setWaitingPeriodDays(parseInteger(optional(row, "waitingPeriodDays"), "waitingPeriodDays", 0));
        agrochemical.setManufacturer(optional(row, "manufacturer"));
        agrochemical.setActive(parseBoolean(optional(row, "active"), Boolean.TRUE));
        agrochemical.setCreatedAt(now());
        return agrochemical;
    }

    private AgrochemicalCategory parseCategory(String value) {
        try {
            return AgrochemicalCategory.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException error) {
            throw new ValidationException("The field 'category' is invalid. Value: " + value
                    + " (allowed: INSECTICIDE, FUNGICIDE, HERBICIDE, FERTILIZER, BIOSTIMULANT, OTHER).", error);
        }
    }
}
