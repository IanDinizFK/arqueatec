# ==============================================================================
# Multi-stage Dockerfile para Arqueatec Backend (Spring Boot 4.1.1 / Java 25)
# Não requer Maven ou JDK local: compila e empacota o código dentro do container.
# ==============================================================================

# Estágio 1: Build com Eclipse Temurin JDK 25 e Maven
FROM eclipse-temurin:25-jdk AS builder

WORKDIR /build

# Copia Maven Wrapper e POM primeiro para cache de dependências
COPY backend/.mvn/ .mvn/
COPY backend/mvnw backend/pom.xml ./
RUN chmod +x ./mvnw

# Baixa dependências para cache das camadas do Docker
RUN ./mvnw dependency:go-offline -B || true

# Copia código-fonte e compila sem executar testes de integração
COPY backend/src/ src/
RUN ./mvnw clean package -DskipTests -B

# Estágio 2: Imagem final enxuta de execução com JRE 25
FROM eclipse-temurin:25-jre

WORKDIR /app

# Instala ferramentas essenciais para healthcheck e timezone
RUN apt-get update && \
    apt-get install -y --no-install-recommends curl tzdata && \
    rm -rf /var/lib/apt/lists/*

# Criação de grupo e usuário de serviço sem privilégios de root (segurança DITEC)
RUN groupadd -r spring && useradd -r -u 1001 -g spring spring

# Criação dos diretórios graváveis com permissões restritas
RUN mkdir -p /app/uploads /app/tmp && chown -R spring:spring /app

# Copia o JAR empacotado no estágio de build
COPY --from=builder --chown=spring:spring /build/target/backend-0.0.1-SNAPSHOT.jar /app/app.jar

USER spring:spring

EXPOSE 8080 8081

ENV TZ=America/Sao_Paulo \
    SPRING_PROFILES_ACTIVE=local \
    JAVA_OPTS="-Xms256m -Xmx1280m -XX:+UseG1GC -XX:MaxMetaspaceSize=256m -XX:+ExitOnOutOfMemoryError -Djava.io.tmpdir=/app/tmp -Djava.security.egd=file:/dev/./urandom"

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 \
    CMD curl -fs http://127.0.0.1:8081/actuator/health/liveness || curl -fs http://127.0.0.1:8080/actuator/health/liveness || exit 1

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
