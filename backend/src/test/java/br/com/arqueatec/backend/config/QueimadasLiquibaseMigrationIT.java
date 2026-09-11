package br.com.arqueatec.backend.config;

import liquibase.Contexts;
import liquibase.Liquibase;
import liquibase.database.DatabaseFactory;
import liquibase.database.jvm.JdbcConnection;
import liquibase.resource.ClassLoaderResourceAccessor;
import liquibase.LabelExpression;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Exercita o changelog em um PostgreSQL local descartável, quando configurado.
 *
 * <p>Execução: {@code -Dqueimadas.migration.jdbc-url=jdbc:postgresql://127.0.0.1:55432/queimadas_migration}
 * e, opcionalmente, {@code -Dqueimadas.migration.username=postgres} e
 * {@code -Dqueimadas.migration.password=}.</p>
 */
@EnabledIfSystemProperty(named = "queimadas.migration.jdbc-url", matches = ".+")
class QueimadasLiquibaseMigrationIT {

	private static final String JDBC_URL_PROPERTY = "queimadas.migration.jdbc-url";
	private static final String USERNAME_PROPERTY = "queimadas.migration.username";
	private static final String PASSWORD_PROPERTY = "queimadas.migration.password";

	@Test
	void deveAplicarReaplicarEValidarChangelogEmPostgresql() throws Exception {
		try (Connection connection = openConnection()) {
			Liquibase firstRun = liquibase(connection);
			firstRun.update(new Contexts());
			int changesetsAfterFirstRun = countChangesets(connection);

			assertStructure(connection);

			Liquibase secondRun = liquibase(connection);
			secondRun.update(new Contexts());
			int changesetsAfterSecondRun = countChangesets(connection);

			assertThat(changesetsAfterSecondRun).isEqualTo(changesetsAfterFirstRun);
			assertStructure(connection);

			Liquibase rollback = liquibase(connection);
			rollback.rollback(2, new Contexts(), new LabelExpression());
			assertThat(countTables(connection)).isZero();
			assertThat(countChangesets(connection)).isEqualTo(changesetsAfterFirstRun - 2);
		}
	}

	private static Connection openConnection() throws SQLException {
		return DriverManager.getConnection(
				System.getProperty(JDBC_URL_PROPERTY, ""),
				System.getProperty(USERNAME_PROPERTY, "postgres"),
				System.getProperty(PASSWORD_PROPERTY, ""));
	}

	private static Liquibase liquibase(Connection connection) throws Exception {
		return new Liquibase(
				"db/changelog/changelog.xml",
				new ClassLoaderResourceAccessor(),
				DatabaseFactory.getInstance().findCorrectDatabaseImplementation(new JdbcConnection(connection)));
	}

	private static void assertStructure(Connection connection) throws Exception {
		assertThat(countTables(connection)).isEqualTo(6);
		assertThat(countSources(connection)).isEqualTo(2);
		assertThat(countNamedIndexes(connection)).isEqualTo(10);
		assertThat(countForeignKeys(connection)).isEqualTo(6);
		assertThat(countPrimaryKeys(connection)).isEqualTo(6);
		assertThat(countUniqueConstraints(connection)).isEqualTo(6);
		assertThat(countCheckConstraints(connection)).isEqualTo(14);
		assertThat(countLgpdComments(connection)).isEqualTo(6);
	}

	private static int countChangesets(Connection connection) throws Exception {
		try (var statement = connection.createStatement();
			 var result = statement.executeQuery("select count(*) from databasechangelog")) {
			result.next();
			return result.getInt(1);
		}
	}

	private static int countTables(Connection connection) throws Exception {
		try (var statement = connection.createStatement();
			 var result = statement.executeQuery("""
				select count(*)
				from information_schema.tables
				where table_schema = 'public'
				  and table_name in (
					  'tb_queimadas_fontes', 'tb_queimadas_lotes', 'tb_queimadas_focos',
					  'tb_queimadas_agregados_diarios', 'tb_queimadas_areas_mensais',
					  'tb_queimadas_retratos')""")) {
			result.next();
			return result.getInt(1);
		}
	}

	private static int countSources(Connection connection) throws Exception {
		try (var statement = connection.createStatement();
			 var result = statement.executeQuery("""
				select count(*)
				from tb_queimadas_fontes
				where ek_codigo in ('INPE', 'MAPBIOMAS')""")) {
			result.next();
			return result.getInt(1);
		}
	}

	private static int countNamedIndexes(Connection connection) throws Exception {
		try (var statement = connection.createStatement();
			 var result = statement.executeQuery("""
				select count(*)
				from pg_indexes
				where schemaname = 'public'
				  and indexname in (
					  'idx_queimadas_lotes_fonte_competencia',
					  'idx_queimadas_focos_municipio_data', 'idx_queimadas_focos_estado_data',
					  'idx_queimadas_focos_data', 'idx_queimadas_focos_lote',
					  'idx_queimadas_agregados_janela', 'idx_queimadas_agregados_lote',
					  'idx_queimadas_areas_janela', 'idx_queimadas_areas_lote',
					  'idx_queimadas_retratos_lote')""")) {
			result.next();
			return result.getInt(1);
		}
	}

	private static int countForeignKeys(Connection connection) throws Exception {
		try (var statement = connection.createStatement();
			 var result = statement.executeQuery("""
				select count(*)
				from pg_constraint
				where contype = 'f'
				  and conname like 'fk_queimadas_%'""")) {
			result.next();
			return result.getInt(1);
		}
	}

	private static int countPrimaryKeys(Connection connection) throws Exception {
		return countConstraints(connection, "contype = 'p' and conname like 'pk_queimadas_%'");
	}

	private static int countUniqueConstraints(Connection connection) throws Exception {
		return countConstraints(connection, "contype = 'u' and conname like 'uq_queimadas_%'");
	}

	private static int countCheckConstraints(Connection connection) throws Exception {
		return countConstraints(connection, "contype = 'c' and conname like 'ck_queimadas_%'");
	}

	private static int countConstraints(Connection connection, String predicate) throws Exception {
		try (var statement = connection.createStatement();
			 var result = statement.executeQuery("select count(*) from pg_constraint where " + predicate)) {
			result.next();
			return result.getInt(1);
		}
	}

	private static int countLgpdComments(Connection connection) throws Exception {
		try (var statement = connection.createStatement();
			 var result = statement.executeQuery("""
				select count(*)
				from pg_class
				where relnamespace = 'public'::regnamespace
				  and relname like 'tb_queimadas_%'
				  and obj_description(oid, 'pg_class') like 'LGPD:%'""")) {
			result.next();
			return result.getInt(1);
		}
	}
}
