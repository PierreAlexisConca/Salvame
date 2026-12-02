package pe.edu.vallegrande.avsa;

import io.r2dbc.spi.ConnectionFactory;
import io.r2dbc.spi.ConnectionFactoryMetadata;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;

@SpringBootTest(properties = {
        "avsa.seeding.enabled=false",
        "avsa.mongo.initializer.enabled=false",
        "spring.r2dbc.pool.enabled=false",
        "spring.r2dbc.pool.initial-size=0",
        "spring.r2dbc.pool.max-size=1",
        "spring.data.mongodb.uri=mongodb://localhost:27017/avsa_test"
})
@Import(AvsaApplicationTests.TestDatabaseBeans.class)
class AvsaApplicationTests {

    @Test
    void contextLoads() {
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class TestDatabaseBeans {

        @Bean
        @Primary
        ConnectionFactory connectionFactory() {
            ConnectionFactory factory = Mockito.mock(ConnectionFactory.class);
            ConnectionFactoryMetadata metadata = Mockito.mock(ConnectionFactoryMetadata.class);
            Mockito.when(metadata.getName()).thenReturn("Microsoft SQL Server");
            Mockito.when(factory.getMetadata()).thenReturn(metadata);
            return factory;
        }
    }
}
