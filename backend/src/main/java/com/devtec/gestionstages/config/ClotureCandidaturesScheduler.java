package com.devtec.gestionstages.config;

import com.devtec.gestionstages.service.ClotureCandidaturesService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

/**
 * Service d'arrière-plan : clôture les candidatures à la date de début du stage
 * et notifie chaque candidat de la décision déjà enregistrée.
 * Exécuté chaque nuit à 00:05 (rattrapage également au démarrage de l'application).
 * Le cron est modifiable via la propriété {@code candidatures.cloture.cron}.
 */
@Configuration
@EnableScheduling
@RequiredArgsConstructor
@Slf4j
public class ClotureCandidaturesScheduler {

    private final ClotureCandidaturesService clotureService;

    @Scheduled(cron = "${candidatures.cloture.cron:0 5 0 * * *}", zone = CalendrierCandidatures.ZONE_ID)
    public void cloturerQuotidiennement() {
        executer("planifiée");
    }

    @EventListener(ApplicationReadyEvent.class)
    public void cloturerAuDemarrage() {
        executer("au démarrage");
    }

    private void executer(String contexte) {
        try {
            int nb = clotureService.cloturerCandidaturesExpirees();
            log.info("Clôture automatique des candidatures ({}) : {} projet(s) clôturé(s)", contexte, nb);
        } catch (RuntimeException e) {
            log.error("Échec de la clôture automatique des candidatures ({})", contexte, e);
        }
    }
}
