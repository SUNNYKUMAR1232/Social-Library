FROM maven:3.9.9-eclipse-temurin-21-alpine AS builder
WORKDIR /app
COPY pom.xml .
RUN mvn dependency:go-offline -B
COPY src ./src
RUN mvn clean package -DskipTests -B

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S openshelf && adduser -S openshelf -G openshelf
COPY --from=builder /app/target/*.jar app.jar
RUN mkdir -p /data/openshelf/books && chown -R openshelf:openshelf /data/openshelf
USER openshelf
EXPOSE 8080
ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=75.0", "-jar", "app.jar"]
