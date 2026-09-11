package br.com.arqueatec.backend.job;

import br.com.arqueatec.backend.service.RetencaoContatoService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component public class RetencaoContatoJob { private final RetencaoContatoService service; public RetencaoContatoJob(RetencaoContatoService service){this.service=service;} @Scheduled(cron="${arqueatec.contact.retention-cron}") public void executar(){service.anonimizarVencidos();} }
