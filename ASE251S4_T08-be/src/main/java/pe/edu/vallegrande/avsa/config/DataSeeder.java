package pe.edu.vallegrande.avsa.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import reactor.core.publisher.Mono;

/*
 * Starts every domain seeder as one reactive flow. Subscribing here keeps startup
 * non-blocking while still letting each seeder guard its own collection.
 */
@Slf4j
@Configuration
@ConditionalOnProperty(prefix = "avsa", name = "seeding.enabled", havingValue = "true", matchIfMissing = true)
@RequiredArgsConstructor
public class DataSeeder {

    private final AgrochemicalSeeder agrochemicalSeeder;
    private final ProductSeeder productSeeder;
    private final CustomerSeeder customerSeeder;

    @Bean
    ApplicationRunner seedDatabase() {
        return args -> Mono.when(
                        agrochemicalSeeder.seed(),
                        productSeeder.seed(),
                        customerSeeder.seed())
                .doOnError(error -> log.error("Database seeding failed", error))
                // Seeding failures must not abort startup: the app remains usable and can retry on the next boot.
                .onErrorComplete()
                .subscribe();
    }
}
