# ==============================================================================
# Dockerfile para Arqueatec Backend (Spring Boot 4.1.1 / Java 25)
# Requer artefato JAR pré-compilado (ex.: mvn clean package -DskipTests)
# ==============================================================================

FROM eclipse-temurin:25-jre

WORKDIR /app

# Parâmetro configurável para localização do JAR
ARG JAR_FILE=backend/target/backend-0.0.1-SNAPSHOT.jar

# Instala ferramentas essenciais para healthcheck e timezone
RUN apt-get update && \
    apt-get install -y --no-install-recommends curl tzdata && \
    rm -rf /var/lib/apt/lists/*

# Criação de grupo e usuário de serviço sem privilégios de root (segurança DITEC)
RUN groupadd -r spring && useradd -r -u 1001 -g spring spring

# Criação dos diretórios graváveis com permissões restritas
RUN mkdir -p /app/uploads /app/tmp && chown -R spring:spring /app

# Copia o artefato compilado
COPY --chown=spring:spring ${JAR_FILE} /app/app.jar

USER spring:spring

EXPOSE 8080 8081

ENV TZ=America/Sao_Paulo \
    SPRING_PROFILES_ACTIVE=local \
    JAVA_OPTS="-Xms256m -Xmx1280m -XX:+UseG1GC -XX:MaxMetaspaceSize=256m -XX:+ExitOnOutOfMemoryError -Djava.io.tmpdir=/app/tmp -Djava.security.egd=file:/dev/./urandom"

# No profile prod o Actuator fica em 127.0.0.1:8081; nos demais, na porta da aplicação.
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 \
    CMD curl -fs http://127.0.0.1:8081/actuator/health/liveness || curl -fs http://127.0.0.1:8080/actuator/health/liveness || exit 1

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
