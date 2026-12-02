# AVSA backend — help

Reactive Spring Boot API for the AVSA agroindustrial system. The service listens on
port `8081`, stores master data in MongoDB and transactional data in SQL Server
through R2DBC.

## Requirements

- JDK 25
- MongoDB (local or Atlas) for the `agrochemicals`, `products` and `customers` collections
- SQL Server for the transactional tables (`customer_orders_s4`, `customer_order_details_s4`,
  `agrochemical_applications`, `agrochemical_application_details`, `product_stock_movements`)

No local installation is needed to compile: the Maven wrapper downloads the toolchain.

## Build and test

```bash
./mvnw clean test
# Windows
.\mvnw.cmd clean test
```

`clean test` compiles the project and runs the suite without live databases. The smoke
test disables the startup runners and supplies a lazy R2DBC stub through `src/test/resources`.

## Run locally

```bash
./mvnw spring-boot:run
```

Configuration is read from `src/main/resources/application.yaml` (also mirrored to
`application.yml`). Every environment-dependent value has an override:

| Variable | Purpose |
|---|---|
| `R2DBC_URL` | SQL Server R2DBC connection URL |
| `R2DBC_USERNAME` | SQL Server user |
| `R2DBC_PASSWORD` | SQL Server password |
| `MONGODB_URI` | MongoDB connection URI |

Swagger UI is available at `/swagger-ui.html` and the OpenAPI document at `/v3/api-docs`.

## Deployment

Backend Kubernetes manifests live in `k8s/` and are mirrored in the repository-root
`manifest/` directory:

- `03-backend-deployment.yml`
- `04-backend-service.yml`

Apply them together with the namespace, ConfigMap and Secret manifests from `k8s/`.
