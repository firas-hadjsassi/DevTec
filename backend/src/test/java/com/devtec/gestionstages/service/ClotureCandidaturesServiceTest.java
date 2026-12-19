package com.devtec.gestionstages.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.devtec.gestionstages.entity.Candidature;
import com.devtec.gestionstages.entity.ProjetStage;
import com.devtec.gestionstages.entity.StatutCandidature;
import com.devtec.gestionstages.repository.CandidatureRepository;
import com.devtec.gestionstages.repository.ProjetStageRepository;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ClotureCandidaturesServiceTest {

    @Mock
    private ProjetStageRepository projetRepository;

    @Mock
    private CandidatureRepository candidatureRepository;

    @Mock
    private CandidatureEmailService emailService;

    @InjectMocks
    private ClotureCandidaturesService clotureService;

    @Test
    void clotureLesProjetsDontLaDateDeDebutEstAtteinte() {
        LocalDate aujourdHui = LocalDate.of(2026, 12, 18);
        ProjetStage projet = new ProjetStage();
        projet.setId(1L);
        projet.setTitre("Projet à clôturer");
        projet.setDateDebut(aujourdHui);

        when(projetRepository.findByValideTrueAndCandidaturesClosesFalseAndDateDebutLessThanEqual(aujourdHui))
                .thenReturn(List.of(projet));

        int nombreCloture = clotureService.cloturerCandidaturesExpirees(aujourdHui);

        assertEquals(1, nombreCloture);
        assertTrue(projet.isCandidaturesCloses());
        verify(projetRepository)
                .findByValideTrueAndCandidaturesClosesFalseAndDateDebutLessThanEqual(aujourdHui);
        verify(candidatureRepository)
                .findByProjetIdAndStatutWithProjet(1L, StatutCandidature.ACCEPTEE);
        verify(candidatureRepository)
                .findByProjetIdAndStatutWithProjet(1L, StatutCandidature.REFUSEE);
        verify(emailService, never())
                .envoyerNotificationStatut(org.mockito.ArgumentMatchers.any(Candidature.class));
    }

    @Test
    void notifieChaqueDecisionDejaPrisePourLeProjetCloture() {
        LocalDate aujourdHui = LocalDate.of(2026, 12, 18);
        ProjetStage projet = new ProjetStage();
        projet.setId(7L);
        projet.setTitre("Stage ciblé");
        projet.setDateDebut(aujourdHui);

        Candidature acceptee = creerCandidature(projet, StatutCandidature.ACCEPTEE);
        Candidature refusee = creerCandidature(projet, StatutCandidature.REFUSEE);
        when(projetRepository.findByValideTrueAndCandidaturesClosesFalseAndDateDebutLessThanEqual(aujourdHui))
                .thenReturn(List.of(projet));
        when(candidatureRepository.findByProjetIdAndStatutWithProjet(7L, StatutCandidature.ACCEPTEE))
                .thenReturn(List.of(acceptee));
        when(candidatureRepository.findByProjetIdAndStatutWithProjet(7L, StatutCandidature.REFUSEE))
                .thenReturn(List.of(refusee));

        int nombreCloture = clotureService.cloturerCandidaturesExpirees(aujourdHui);

        assertEquals(1, nombreCloture);
        assertTrue(projet.isCandidaturesCloses());
        assertEquals(StatutCandidature.ACCEPTEE, acceptee.getStatut());
        assertEquals(StatutCandidature.REFUSEE, refusee.getStatut());
        verify(emailService).envoyerNotificationStatut(acceptee);
        verify(emailService).envoyerNotificationStatut(refusee);
        verify(candidatureRepository)
                .findByProjetIdAndStatutWithProjet(7L, StatutCandidature.ACCEPTEE);
        verify(candidatureRepository)
                .findByProjetIdAndStatutWithProjet(7L, StatutCandidature.REFUSEE);
    }

    private static Candidature creerCandidature(ProjetStage projet, StatutCandidature statut) {
        Candidature candidature = new Candidature();
        candidature.setStatut(statut);
        candidature.setProjet(projet);
        return candidature;
    }
}
