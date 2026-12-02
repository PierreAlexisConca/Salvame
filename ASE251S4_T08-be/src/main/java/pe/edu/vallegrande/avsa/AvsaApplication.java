package pe.edu.vallegrande.avsa;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.mongodb.repository.config.EnableReactiveMongoRepositories;
import org.springframework.data.r2dbc.repository.config.EnableR2dbcRepositories;

@SpringBootApplication
@EnableReactiveMongoRepositories(basePackages = "pe.edu.vallegrande.avsa.repository.mongo")
@EnableR2dbcRepositories(basePackages = "pe.edu.vallegrande.avsa.repository.r2dbc")
public class AvsaApplication {

	public static void main(String[] args) {
		SpringApplication.run(AvsaApplication.class, args);
	}
}
