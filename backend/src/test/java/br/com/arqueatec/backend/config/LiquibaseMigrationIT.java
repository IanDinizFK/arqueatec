package br.com.arqueatec.backend.config;

import liquibase.Liquibase;
import liquibase.database.DatabaseFactory;
import liquibase.database.jvm.JdbcConnection;
import liquibase.resource.ClassLoaderResourceAccessor;
import liquibase.Contexts;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.ActiveProfiles;

import java.sql.Connection;
import java.sql.DriverManager;

import static org.assertj.core.api.Assertions.assertThat;

/** Verifica que o changelog pode ser executado novamente sem reaplicar mudanças. */
@ActiveProfiles("test")
class LiquibaseMigrationIT extends PostgresIntegrationTest {

	@Test
	void deveExecutarChangelogDuasVezesSemReaplicarChangesets() throws Exception {
		try (Connection connection = DriverManager.getConnection(
				POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword())) {
			liquibase.Liquibase firstRun = liquibase(connection);
			firstRun.update(new Contexts());
			int changesetsAfterFirstRun = countChangesets(connection);

			liquibase.Liquibase secondRun = liquibase(connection);
			secondRun.update(new Contexts());
			int changesetsAfterSecondRun = countChangesets(connection);

			assertThat(changesetsAfterSecondRun).isEqualTo(changesetsAfterFirstRun);
		}
	}

	@Test
	void deveCriarEstruturaCompletaIndicesFontesEComentarios() throws Exception {
		try (Connection connection = DriverManager.getConnection(
				POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword())) {
			liquibase(connection).update(new Contexts());

			assertThat(countTables(connection)).isEqualTo(6);
			assertThat(countSources(connection)).isEqualTo(2);
			assertThat(countNamedIndexes(connection)).isEqualTo(10);
			assertThat(countForeignKeys(connection)).isEqualTo(6);
			assertThat(countLgpdComments(connection)).isEqualTo(6);
		}
	}

	private static Liquibase liquibase(Connection connection) throws Exception {
		return new Liquibase(
				"db/changelog/changelog.xml",
				new ClassLoaderResourceAccessor(),
				DatabaseFactory.getInstance().findCorrectDatabaseImplementation(new JdbcConnection(connection)));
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
					select count(*) from tb_queimadas_fontes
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
