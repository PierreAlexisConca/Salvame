package pe.edu.vallegrande.avsa.service.impl;

import lombok.RequiredArgsConstructor;
import org.bson.Document;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.ReactiveMongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationOperation;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.stereotype.Service;
import pe.edu.vallegrande.avsa.service.AggregationService;
import reactor.core.publisher.Flux;

import java.util.List;
import java.util.Map;

import static org.springframework.data.mongodb.core.aggregation.Aggregation.group;
import static org.springframework.data.mongodb.core.aggregation.Aggregation.match;
import static org.springframework.data.mongodb.core.aggregation.Aggregation.newAggregation;
import static org.springframework.data.mongodb.core.aggregation.Aggregation.project;
import static org.springframework.data.mongodb.core.aggregation.Aggregation.sort;

@Service
@RequiredArgsConstructor
public class AggregationServiceImpl implements AggregationService {

    private static final String PRODUCTS_COLLECTION = "products";
    private static final String AGROCHEMICALS_COLLECTION = "agrochemicals";
    private static final int PRICE_DECIMALS = 2;
    private static final int WAITING_DAYS_DECIMALS = 1;

    private final ReactiveMongoTemplate reactiveMongoTemplate;

    @Override
    public Flux<Map<String, Object>> getProductsSummaryByCategory() {
        AggregationOperation groupStage = group("category")
                .count().as("totalProducts")
                .sum("currentStock").as("totalStock")
                // unitPrice is stored as Decimal128, so $avg needs an explicit $toDouble.
                .avg(context -> new Document("$avg", new Document("$toDouble", "$unitPrice")))
                .as("averagePrice");

        AggregationOperation projectStage = project()
                .andExclude("_id")
                .and("_id").as("category")
                .andInclude("totalProducts", "totalStock")
                .and(context -> new Document("$round",
                        List.of("$averagePrice", PRICE_DECIMALS)))
                .as("averagePrice");

        AggregationOperation sortStage = sort(Sort.by(Sort.Direction.DESC, "totalStock"));

        return aggregate(newAggregation(groupStage, projectStage, sortStage), PRODUCTS_COLLECTION);
    }

    @Override
    public Flux<Map<String, Object>> getAgrochemicalsByManufacturer() {
        AggregationOperation matchStage = match(Criteria.where("active").is(true));

        AggregationOperation groupStage = group("manufacturer")
                .count().as("totalProducts")
                .addToSet("category").as("categories")
                .avg("waitingPeriodDays").as("averageWaitingDays");

        AggregationOperation projectStage = project()
                .andExclude("_id")
                .and("_id").as("manufacturer")
                .andInclude("totalProducts", "categories")
                .and(context -> new Document("$round",
                        List.of("$averageWaitingDays", WAITING_DAYS_DECIMALS)))
                .as("averageWaitingDays");

        AggregationOperation sortStage = sort(Sort.by(Sort.Direction.DESC, "totalProducts"));

        return aggregate(newAggregation(matchStage, groupStage, projectStage, sortStage),
                AGROCHEMICALS_COLLECTION);
    }

    @SuppressWarnings("unchecked")
    private Flux<Map<String, Object>> aggregate(Aggregation aggregation, String collection) {
        return (Flux<Map<String, Object>>) (Flux<?>) reactiveMongoTemplate
                .aggregate(aggregation, collection, Map.class);
    }
}
