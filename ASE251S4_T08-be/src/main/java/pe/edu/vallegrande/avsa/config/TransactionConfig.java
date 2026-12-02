package pe.edu.vallegrande.avsa.config;

import io.r2dbc.spi.ConnectionFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.r2dbc.connection.R2dbcTransactionManager;
import org.springframework.transaction.annotation.EnableTransactionManagement;

/*
 * Defines the transaction boundary: R2DBC transactions cover SQL Server only. MongoDB
 * writes use atomic single-document updates and explicit compensation when several
 * engines participate in one flow.
 */
@Configuration
@EnableTransactionManagement
public class TransactionConfig {

    /* Declaring the manager explicitly documents the SQL-only boundary and avoids auto-config order dependencies. */
    @Bean
    @Primary
    public R2dbcTransactionManager transactionManager(ConnectionFactory connectionFactory) {
        return new R2dbcTransactionManager(connectionFactory);
    }
}
