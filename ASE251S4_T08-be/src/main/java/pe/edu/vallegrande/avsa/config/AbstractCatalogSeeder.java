package pe.edu.vallegrande.avsa.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import reactor.core.publisher.Mono;

import java.util.List;

@Slf4j
public abstract class AbstractCatalogSeeder<T> {

    private final ReactiveMongoRepository<T, String> repository;
    private final String catalogName;

    protected AbstractCatalogSeeder(ReactiveMongoRepository<T, String> repository, String catalogName) {
        this.repository = repository;
        this.catalogName = catalogName;
    }

    public Mono<Void> seed() {
        return repository.count()
                .flatMap(count -> count > 0 ? skip(count) : insert());
    }

    private Mono<Void> skip(long count) {
        log.info("{} catalog already has {} records; skipping seed", catalogName, count);
        return Mono.empty();
    }

    private Mono<Void> insert() {
        List<T> fixtures = fixtures();
        log.info("Seeding {} {} record(s)", fixtures.size(), catalogName);
        return repository.saveAll(fixtures)
                .then()
                .doOnSuccess(ignored -> log.info("{} seed completed", catalogName));
    }

    protected abstract List<T> fixtures();
}
