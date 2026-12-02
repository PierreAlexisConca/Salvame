package pe.edu.vallegrande.avsa.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import pe.edu.vallegrande.avsa.exception.BusinessRuleException;
import pe.edu.vallegrande.avsa.exception.ResourceNotFoundException;
import pe.edu.vallegrande.avsa.model.Agrochemical;
import pe.edu.vallegrande.avsa.repository.mongo.AgrochemicalRepository;
import pe.edu.vallegrande.avsa.service.AgrochemicalService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class AgrochemicalServiceImpl implements AgrochemicalService {

    private final AgrochemicalRepository agrochemicalRepository;

    @Override
    public Flux<Agrochemical> findAll() {
        return agrochemicalRepository.findAll();
    }

    @Override
    public Flux<Agrochemical> findAllActive() {
        return agrochemicalRepository.findByActiveTrue();
    }

    @Override
    public Flux<Agrochemical> findAllInactive() {
        return agrochemicalRepository.findByActiveFalse();
    }

    @Override
    public Mono<Agrochemical> findById(String id) {
        return agrochemicalRepository.findById(id);
    }

    @Override
    public Mono<Agrochemical> create(Agrochemical agrochemical) {
        agrochemical.setId(null);
        agrochemical.setActive(true);
        agrochemical.setCreatedAt(LocalDateTime.now());
        agrochemical.setDeletedAt(null);
        agrochemical.setRestoredAt(null);
        return agrochemicalRepository.save(agrochemical);
    }

    @Override
    public Mono<Agrochemical> update(String id, Agrochemical incoming) {
        return agrochemicalRepository.findById(id)
                .switchIfEmpty(Mono.error(notFound(id)))
                .map(existing -> applyChanges(existing, incoming))
                .flatMap(agrochemicalRepository::save);
    }

    private Agrochemical applyChanges(Agrochemical existing, Agrochemical incoming) {
        existing.setCommercialName(incoming.getCommercialName());
        existing.setActiveIngredient(incoming.getActiveIngredient());
        existing.setCategory(incoming.getCategory());
        existing.setSenasaRegistrationNumber(incoming.getSenasaRegistrationNumber());
        existing.setRegistrationExpiry(incoming.getRegistrationExpiry());
        existing.setMaxDose(incoming.getMaxDose());
        existing.setWaitingPeriodDays(incoming.getWaitingPeriodDays());
        existing.setManufacturer(incoming.getManufacturer());
        existing.setUpdatedAt(LocalDateTime.now());
        return existing;
    }

    @Override
    public Mono<Agrochemical> delete(String id) {
        return agrochemicalRepository.findById(id)
                .switchIfEmpty(Mono.error(notFound(id)))
                .flatMap(agrochemical -> {
                    if (Boolean.FALSE.equals(agrochemical.getActive())) {
                        return Mono.error(new BusinessRuleException(
                                "Agrochemical already inactive: " + id));
                    }
                    agrochemical.setActive(false);
                    agrochemical.setDeletedAt(LocalDateTime.now());
                    return agrochemicalRepository.save(agrochemical);
                });
    }

    @Override
    public Mono<Agrochemical> restore(String id) {
        return agrochemicalRepository.findById(id)
                .switchIfEmpty(Mono.error(notFound(id)))
                .flatMap(agrochemical -> {
                    if (Boolean.TRUE.equals(agrochemical.getActive())) {
                        return Mono.error(new BusinessRuleException(
                                "Agrochemical already active: " + id));
                    }
                    agrochemical.setActive(true);
                    agrochemical.setRestoredAt(LocalDateTime.now());
                    agrochemical.setDeletedAt(null);
                    return agrochemicalRepository.save(agrochemical);
                });
    }

    private ResourceNotFoundException notFound(String id) {
        return new ResourceNotFoundException("Agrochemical not found: " + id);
    }
}
