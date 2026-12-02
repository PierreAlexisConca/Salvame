package pe.edu.vallegrande.avsa.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.edu.vallegrande.avsa.dto.AgrochemicalApplicationDetailRequest;
import pe.edu.vallegrande.avsa.dto.AgrochemicalApplicationRequest;
import pe.edu.vallegrande.avsa.dto.AgrochemicalApplicationResponse;
import pe.edu.vallegrande.avsa.exception.ResourceNotFoundException;
import pe.edu.vallegrande.avsa.model.Agrochemical;
import pe.edu.vallegrande.avsa.model.AgrochemicalApplication;
import pe.edu.vallegrande.avsa.model.AgrochemicalApplication.ApplicationStatus;
import pe.edu.vallegrande.avsa.model.AgrochemicalApplicationDetail;
import pe.edu.vallegrande.avsa.repository.r2dbc.AgrochemicalApplicationDetailRepository;
import pe.edu.vallegrande.avsa.repository.r2dbc.AgrochemicalApplicationRepository;
import pe.edu.vallegrande.avsa.util.SequenceNumberGenerator;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class AgrochemicalApplicationService {

    private static final String APPLICATION_NUMBER_PATTERN = "APP-%s-%03d";
    private static final BigDecimal ZERO_AMOUNT = BigDecimal.ZERO;
    private static final String INITIAL_STATUS = ApplicationStatus.SCHEDULED.name();

    private final AgrochemicalApplicationRepository applicationRepository;
    private final AgrochemicalApplicationDetailRepository detailRepository;
    private final AgrochemicalApplicationValidator validator;
    private final AgrochemicalApplicationResponseMapper responseMapper;

    public Flux<AgrochemicalApplicationResponse> listAll() {
        log.info("Listing all active agrochemical applications");
        return applicationRepository.findByActiveTrue()
                .doOnNext(app -> log.debug("Found application: {}", app.getApplicationNumber()))
                .flatMap(this::buildResponse)
                .doOnError(error -> log.error("Error listing applications", error))
                .onErrorResume(error -> {
                    log.error("Returning empty list due to error in listAll", error);
                    return Flux.empty();
                });
    }

    public Mono<AgrochemicalApplicationResponse> findById(Long id) {
        return applicationRepository.findById(id).flatMap(this::buildResponse);
    }

    @Transactional
    public Mono<AgrochemicalApplicationResponse> create(AgrochemicalApplicationRequest request) {
        log.info("[AgrochemicalApplication] Creating new application for field: {}", request.getFieldName());

        return validator.validateDetails(request)
                .then(validator.validateAgrochemicals(request.getDetails()))
                .flatMap(agrochemicalById -> generateApplicationNumber()
                        .flatMap(number -> saveCreation(number, request, agrochemicalById)))
                .flatMap(this::buildResponse)
                .doOnSuccess(res -> log.info("[AgrochemicalApplication] Application created: {}, total cost={}",
                        res.getApplicationNumber(), res.getTotalCost()));
    }

    @Transactional
    public Mono<AgrochemicalApplicationResponse> edit(Long id, AgrochemicalApplicationRequest request) {
        log.info("[AgrochemicalApplication] Editing application ID: {}", id);

        return validator.validateDetails(request)
                .then(applicationRepository.findById(id))
                .switchIfEmpty(Mono.error(new ResourceNotFoundException(
                        "Application not found with ID: " + id)))
                .flatMap(existing -> {
                    validator.validateEditableStatus(existing);
                    return validator.validateAgrochemicals(request.getDetails())
                            .flatMap(agrochemicalById -> saveEdition(id, existing, request, agrochemicalById));
                })
                .flatMap(this::buildResponse)
                .doOnSuccess(res -> log.info("[AgrochemicalApplication] Application edited: {}, new total cost={}",
                        res.getApplicationNumber(), res.getTotalCost()));
    }

    private Mono<AgrochemicalApplication> saveCreation(String applicationNumber,
                                                       AgrochemicalApplicationRequest request,
                                                       Map<String, Agrochemical> agrochemicalById) {
        return applicationRepository.save(buildApplication(applicationNumber, request))
                .flatMap(saved -> saveWithTotal(saved, request, agrochemicalById));
    }

    private AgrochemicalApplication buildApplication(String applicationNumber,
                                                      AgrochemicalApplicationRequest request) {
        AgrochemicalApplication application = new AgrochemicalApplication();
        application.setApplicationNumber(applicationNumber);
        application.setFieldName(request.getFieldName());
        application.setAreaHectares(request.getAreaHectares());
        application.setApplicationDate(request.getApplicationDate());
        application.setResponsible(request.getResponsible());
        application.setTemperatureCelsius(request.getTemperatureCelsius());
        application.setHumidityPercentage(request.getHumidityPercentage());
        application.setWindConditions(request.getWindConditions());
        application.setStatus(INITIAL_STATUS);
        application.setRemarks(request.getRemarks());
        application.setTotalProducts(request.getDetails().size());
        application.setTotalCost(ZERO_AMOUNT);
        application.setActive(true);
        application.setCreatedAt(LocalDateTime.now());
        application.setUpdatedAt(LocalDateTime.now());
        return application;
    }

    private Mono<AgrochemicalApplication> saveEdition(Long id,
                                                      AgrochemicalApplication existing,
                                                      AgrochemicalApplicationRequest request,
                                                      Map<String, Agrochemical> agrochemicalById) {
        updateApplication(existing, request);
        return detailRepository.deleteByApplicationId(id)
                .then(Mono.just(existing))
                .flatMap(application -> saveWithTotal(application, request, agrochemicalById));
    }

    private void updateApplication(AgrochemicalApplication application,
                                   AgrochemicalApplicationRequest request) {
        application.setFieldName(request.getFieldName());
        application.setAreaHectares(request.getAreaHectares());
        application.setApplicationDate(request.getApplicationDate());
        application.setResponsible(request.getResponsible());
        application.setTemperatureCelsius(request.getTemperatureCelsius());
        application.setHumidityPercentage(request.getHumidityPercentage());
        application.setWindConditions(request.getWindConditions());
        application.setRemarks(request.getRemarks());
        application.setTotalProducts(request.getDetails().size());
        application.setUpdatedAt(LocalDateTime.now());
    }

    private Mono<AgrochemicalApplication> saveWithTotal(AgrochemicalApplication application,
                                                        AgrochemicalApplicationRequest request,
                                                        Map<String, Agrochemical> agrochemicalById) {
        // Reuse the validated catalog to preserve category and maxDose checks.
        return saveDetails(application.getId(), request.getDetails(), agrochemicalById)
                .flatMap(details -> {
                    application.setTotalCost(totalCost(details));
                    return applicationRepository.save(application);
                });
    }

    private BigDecimal totalCost(List<AgrochemicalApplicationDetail> details) {
        return details.stream()
                .map(AgrochemicalApplicationDetail::getTotalCost)
                .reduce(ZERO_AMOUNT, BigDecimal::add);
    }

    private Mono<List<AgrochemicalApplicationDetail>> saveDetails(
            Long applicationId,
            List<AgrochemicalApplicationDetailRequest> detailRequests,
            Map<String, Agrochemical> agrochemicalById) {
        return Flux.fromIterable(detailRequests)
                .concatMap(detailRequest -> {
                    Agrochemical agrochemical = agrochemicalById.get(detailRequest.getAgrochemicalId());
                    return detailRepository.save(buildDetail(applicationId, detailRequest, agrochemical));
                })
                .collectList();
    }

    private AgrochemicalApplicationDetail buildDetail(Long applicationId,
                                                      AgrochemicalApplicationDetailRequest detailRequest,
                                                      Agrochemical agrochemical) {
        AgrochemicalApplicationDetail detail = new AgrochemicalApplicationDetail();
        detail.setApplicationId(applicationId);
        detail.setAgrochemicalId(agrochemical.getId());
        detail.setAgrochemicalName(agrochemical.getCommercialName());
        detail.setCategory(agrochemical.getCategory().toString());
        detail.setAppliedDose(detailRequest.getAppliedDose());
        detail.setUnitMeasure(detailRequest.getUnitMeasure());
        detail.setTreatedAreaHectares(detailRequest.getTreatedAreaHectares());
        detail.setUnitCost(agrochemical.getMaxDose());
        detail.setTotalCost(detailRequest.getAppliedDose().multiply(agrochemical.getMaxDose()));
        detail.setRemark(detailRequest.getRemark());
        detail.setCreatedAt(LocalDateTime.now());
        return detail;
    }

    private Mono<String> generateApplicationNumber() {
        return SequenceNumberGenerator.generate(APPLICATION_NUMBER_PATTERN,
                applicationRepository.countByApplicationDateToday());
    }

    private Mono<AgrochemicalApplicationResponse> buildResponse(AgrochemicalApplication application) {
        return detailRepository.findByApplicationId(application.getId())
                .map(responseMapper::toDetailResponse)
                .collectList()
                .map(details -> responseMapper.toResponse(application, details));
    }
}
