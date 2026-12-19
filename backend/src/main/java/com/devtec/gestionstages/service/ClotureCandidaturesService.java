package com.devtec.gestionstages.service;

import com.devtec.gestionstages.config.CalendrierCandidatures;
import com.devtec.gestionstages.entity.Candidature;
import com.devtec.gestionstages.entity.ProjetStage;
import com.devtec.gestionstages.entity.StatutCandidature;
import com.devtec.gestionstages.repository.CandidatureRepository;
import com.devtec.gestionstages.repository.ProjetStageRepository;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Clôture automatique des candidatures : à la date de début du stage, les candidatures
 * du projet ne sont plus acceptées. Chaque candidat est ensuite notifié de sa décision
 * après validation de la transaction.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class ClotureCandidaturesService {

    private final ProjetStageRepository projetRepository;
    private final CandidatureRepository candidatureRepository;
    private final CandidatureEmailService emailService;

    /** Clôture tous les projets validés dont la date de début est atteinte. @return le nombre de projets clôturés. */
    @Transactional
    public int cloturerCandidaturesExpirees() {
        return cloturerCandidaturesExpirees(LocalDate.now(CalendrierCandidatures.ZONE));
    }

    @Transactional
    public int cloturerCandidaturesExpirees(LocalDate aujourdHui) {
        List<ProjetStage> aCloturer = projetRepository
                .findByValideTrueAndCandidaturesClosesFalseAndDateDebutLessThanEqual(aujourdHui);
        aCloturer.forEach(projet -> {
            projet.setCandidaturesCloses(true);
            List.of(StatutCandidature.ACCEPTEE, StatutCandidature.REFUSEE).forEach(statut ->
                    candidatureRepository.findByProjetIdAndStatutWithProjet(projet.getId(), statut)
                            .forEach(this::notifierStatutApresCommit));
            log.info("Candidatures clôturées automatiquement pour le projet #{} « {} » (début le {})",
                    projet.getId(), projet.getTitre(), projet.getDateDebut());
        });
        return aCloturer.size();
    }

    private void notifierStatutApresCommit(Candidature candidature) {
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    emailService.envoyerNotificationStatut(candidature);
                }
            });
            return;
        }
        emailService.envoyerNotificationStatut(candidature);
    }
}
