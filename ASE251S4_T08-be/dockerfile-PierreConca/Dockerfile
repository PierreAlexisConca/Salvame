# ============================================================
# Dockerfile — Spring WebFlux + MongoDB (Java 25)
# Usuario Docker Hub: alexandraquispe
# Imagen: alexandraquispe/avsa-backend-pierreconca:latest
# ============================================================

# ── Stage 1: Build con Maven ─────────────────────────────────
FROM maven:3.9-eclipse-temurin-25-alpine AS builder
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn clean package -DskipTests

# ── Stage 2: Runtime con JRE 25 ──────────────────────────────
FROM eclipse-temurin:25-jre-alpine
WORKDIR /app
COPY --from=builder /app/target/*.jar app.jar
EXPOSE 8081
ENTRYPOINT ["java", \
  "-XX:+UseContainerSupport", \
  "-XX:MaxRAMPercentage=75.0", \
  "-XX:InitialRAMPercentage=50.0", \
  "-XX:+ExitOnOutOfMemoryError", \
  "-Djava.security.egd=file:/dev/./urandom", \
  "-jar", "app.jar"]
