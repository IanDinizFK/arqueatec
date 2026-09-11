# Arqueatec API

Fundação da API institucional Arqueatec, executada com Spring Boot 4.1.1, Java 25,
Maven e PostgreSQL 15+. O schema é controlado exclusivamente pelo Liquibase XML.

## Pré-requisitos

- JDK 25 e Maven 3.9+;
- PostgreSQL 15+ disponível;
- Docker Desktop em execução para os testes de integração com Testcontainers.

## Configuração

Os valores de conexão nunca ficam versionados. Defina estas variáveis no ambiente do
processo antes de iniciar a aplicação:

| Variável | Uso |
|---|---|
| `ARQUEATEC_DB_URL` | JDBC URL do PostgreSQL |
| `ARQUEATEC_DB_USERNAME` | usuário da aplicação |
| `ARQUEATEC_DB_PASSWORD` | senha da aplicação |
| `ARQUEATEC_SERVER_PORT` | porta HTTP opcional |

O profile padrão é `local`. Para homologação ou produção, selecione explicitamente
`SPRING_PROFILES_ACTIVE=homolog` ou `SPRING_PROFILES_ACTIVE=prod`.

Cada profile usa somente a origem CORS aprovada para aquele ambiente. A documentação
OpenAPI (`/v3/api-docs` e `/swagger-ui/index.html`) fica habilitada em local e
homologação e desabilitada em produção.

## Executar

```bash
mvn spring-boot:run
mvn -Dspring-boot.run.profiles=homolog spring-boot:run
```

O startup executa o changelog mestre `db/changelog/changelog.xml` e valida o schema
com `spring.jpa.hibernate.ddl-auto=validate`. Não use `ddl-auto=update`.

## Health e operação

- `GET /actuator/health/liveness` — estado do processo;
- `GET /actuator/health/readiness` — estado do processo e do PostgreSQL;
- `X-Correlation-Id` — UUID aceito/gerado e devolvido em toda resposta.

Os detalhes de componentes, URL, usuário e senha do banco não são expostos pelo
Actuator. Erros HTTP usam `application/problem+json` com código, mensagem segura,
timestamp, caminho, correlação e erros de campo quando aplicável.

## Testes

```bash
mvn verify
```

Os testes unitários não exigem banco. Os testes `*IT` iniciam PostgreSQL 15 pelo
Testcontainers e são desabilitados pelo JUnit quando o Docker não está disponível;
no CI, o daemon deve estar habilitado para que a cobertura de bootstrap, health e
idempotência Liquibase seja executada.
