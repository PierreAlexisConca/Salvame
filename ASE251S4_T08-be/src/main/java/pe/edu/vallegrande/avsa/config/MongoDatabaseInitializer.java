package pe.edu.vallegrande.avsa.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.ApplicationRunner;
import org.springframework.data.mongodb.core.ReactiveMongoTemplate;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.List;

/* Initialization is best-effort: startup must not fail when MongoDB is unavailable. */
@Slf4j
@Component
@ConditionalOnProperty(prefix = "avsa", name = "mongo.initializer.enabled", havingValue = "true", matchIfMissing = true)
public class MongoDatabaseInitializer implements ApplicationRunner {

    private static final List<String> COLLECTIONS =
            List.of("agrochemicals", "products", "customers");

    private final ReactiveMongoTemplate mongoTemplate;

    public MongoDatabaseInitializer(ReactiveMongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        mongoTemplate.getMongoDatabaseFactory().getMongoDatabase()
                .doOnNext(db -> log.info("Checking database '{}'", db.getName()))
                .thenMany(createCollections())
                .doOnNext(collection -> log.info("Collection {} ready", collection))
                .doOnError(error -> log.error("MongoDB initialization failed", error))
                .onErrorComplete()
                .subscribe();
    }

    private Flux<String> createCollections() {
        return Flux.fromIterable(COLLECTIONS)
                .flatMap(name -> mongoTemplate.collectionExists(name)
                        .flatMap(exists -> exists
                                ? Mono.just(name + " (already exists)")
                                : mongoTemplate.createCollection(name).then(Mono.just(name + " (created)"))));
    }
}