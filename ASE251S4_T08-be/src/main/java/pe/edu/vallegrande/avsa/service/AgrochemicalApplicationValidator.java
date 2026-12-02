package pe.edu.vallegrande.avsa.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import pe.edu.vallegrande.avsa.dto.AgrochemicalApplicationDetailRequest;
import pe.edu.vallegrande.avsa.dto.AgrochemicalApplicationRequest;
import pe.edu.vallegrande.avsa.exception.InvalidStateException;
import pe.edu.vallegrande.avsa.exception.ResourceNotFoundException;
import pe.edu.vallegrande.avsa.exception.ValidationException;
import pe.edu.vallegrande.avsa.model.Agrochemical;
import pe.edu.vallegrande.avsa.model.AgrochemicalApplication;
import pe.edu.vallegrande.avsa.model.AgrochemicalApplication.ApplicationStatus;
import pe.edu.vallegrande.avsa.repository.mongo.AgrochemicalRepository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Component
@RequiredArgsConstructor
public class AgrochemicalApplicationValidator {

    private static final BigDecimal ZERO_AMOUNT = BigDecimal.ZERO;
    private static final int ZERO_THRESHOLD = 0;

    private final AgrochemicalRepository agrochemicalRepository;

    public Mono<Void> validateDetails(AgrochemicalApplicationRequest request) {
        if (request.getDetails() == null || request.getDetails().isEmpty()) {
            return Mono.error(new ValidationException(
                    "The application must have at least one agrochemical in the detail."));
        }
        return Mono.empty();
    }

    public void validateEditableStatus(AgrochemicalApplication existing) {
        if (ApplicationStatus.COMPLETED.name().equals(existing.getStatus())) {
            throw new InvalidStateException("Cannot edit a completed application.");
        }
        if (ApplicationStatus.CANCELLED.name().equals(existing.getStatus())) {
            throw new InvalidStateException("Cannot edit a cancelled application.");
        }
    }

    public Mono<Map<String, Agrochemical>> validateAgrochemicals(
            List<AgrochemicalApplicationDetailRequest> detailRequests) {
        return Flux.fromIterable(detailRequests)
                .concatMap(this::validateAgrochemical)
                .collectMap(Agrochemical::getId, agrochemical -> agrochemical);
    }

    private Mono<Agrochemical> validateAgrochemical(AgrochemicalApplicationDetailRequest detailRequest) {
        String agrochemicalId = detailRequest.getAgrochemicalId();
        if (agrochemicalId == null || agrochemicalId.isBlank()) {
            return Mono.error(new ValidationException(
                    "Every detail line must reference an agrochemicalId."));
        }
        if (detailRequest.getUnitMeasure() == null || detailRequest.getUnitMeasure().isBlank()) {
            return Mono.error(new ValidationException(
                    "Every detail line must specify a unitMeasure (e.g., L/ha, kg/ha)."));
        }
        return agrochemicalRepository.findById(agrochemicalId)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException(
                        "Agrochemical not found with ID: " + agrochemicalId)))
                .flatMap(agrochemical -> validateDetail(detailRequest, agrochemical)
                        .thenReturn(agrochemical));
    }

    private Mono<Void> validateDetail(AgrochemicalApplicationDetailRequest detailRequest,
                                      Agrochemical agrochemical) {
        return validateAgrochemicalState(agrochemical)
                .then(validatePositiveDose(detailRequest, agrochemical))
                .then(validatePositiveArea(detailRequest, agrochemical))
                .then(validateCatalog(agrochemical))
                .then(validateMaxDose(detailRequest, agrochemical));
    }

    private Mono<Void> validateAgrochemicalState(Agrochemical agrochemical) {
        if (!Boolean.TRUE.equals(agrochemical.getActive())) {
            return Mono.error(new InvalidStateException(
                    "The agrochemical '" + agrochemical.getCommercialName() + "' is inactive."));
        }
        return Mono.empty();
    }

    private Mono<Void> validatePositiveDose(AgrochemicalApplicationDetailRequest detailRequest,
                                            Agrochemical agrochemical) {
        if (detailRequest.getAppliedDose() == null
                || detailRequest.getAppliedDose().compareTo(ZERO_AMOUNT) <= ZERO_THRESHOLD) {
            return Mono.error(new ValidationException(
                    "The applied dose for '" + agrochemical.getCommercialName()
                            + "' must be greater than 0."));
        }
        return Mono.empty();
    }

    private Mono<Void> validatePositiveArea(AgrochemicalApplicationDetailRequest detailRequest,
                                            Agrochemical agrochemical) {
        if (detailRequest.getTreatedAreaHectares() == null
                || detailRequest.getTreatedAreaHectares().compareTo(ZERO_AMOUNT) <= ZERO_THRESHOLD) {
            return Mono.error(new ValidationException(
                    "The treated area for '" + agrochemical.getCommercialName()
                            + "' must be greater than 0."));
        }
        return Mono.empty();
    }

    private Mono<Void> validateCatalog(Agrochemical agrochemical) {
        if (agrochemical.getCategory() == null) {
            return Mono.error(new InvalidStateException(
                    "The agrochemical '" + agrochemical.getCommercialName()
                            + "' has no registered category."));
        }
        if (agrochemical.getMaxDose() == null) {
            return Mono.error(new InvalidStateException(
                    "The agrochemical '" + agrochemical.getCommercialName()
                            + "' has no registered maximum dose."));
        }
        return Mono.empty();
    }

    private Mono<Void> validateMaxDose(AgrochemicalApplicationDetailRequest detailRequest,
                                       Agrochemical agrochemical) {
        if (detailRequest.getAppliedDose().compareTo(agrochemical.getMaxDose()) > ZERO_THRESHOLD) {
            return Mono.error(new ValidationException(
                    "The applied dose for '" + agrochemical.getCommercialName()
                            + "' exceeds the maximum recommended dose of " + agrochemical.getMaxDose()));
        }
        return Mono.empty();
    }
}
