package br.com.arqueatec.backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/** Composition root da API Arqueatec. */
@SpringBootApplication
public class BackendApplication {

	private BackendApplication() {
	}

	public static void main(String[] args) {
		SpringApplication.run(BackendApplication.class, args);
	}
}
