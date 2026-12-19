package com.devtec.gestionstages.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.devtec.gestionstages.dto.CandidatureRequest;
import com.devtec.gestionstages.dto.CandidatureResponse;
import com.devtec.gestionstages.entity.Candidature;
import com.devtec.gestionstages.entity.Competence;
import com.devtec.gestionstages.entity.CompetenceProjet;
import com.devtec.gestionstages.entity.NiveauEtudes;
import com.devtec.gestionstages.entity.ProjetStage;
import com.devtec.gestionstages.entity.StatutCandidature;
import com.devtec.gestionstages.exception.BusinessException;
import com.devtec.gestionstages.repository.CandidatureRepository;
import com.devtec.gestionstages.repository.CompetenceRepository;
import com.devtec.gestionstages.repository.NiveauEtudesRepository;
import com.devtec.gestionstages.repository.ProjetStageRepository;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.multipart.MultipartFile;

@ExtendWith(MockitoExtension.class)
class CandidatureServiceDecisionAutomatiqueTest {

    @Mock
    private CandidatureRepository candidatureRepository;

    @Mock
    private ProjetStageRepository projetRepository;

    @Mock
    private NiveauEtudesRepository niveauRepository;

    @Mock
    private CompetenceRepository competenceRepository;

    @Mock
    private CandidatureEmailService candidatureEmailService;

    @Mock
    private MultipartFile cv;

    @InjectMocks
    private CandidatureService candidatureService;

    @Test
    void premiereCandidatureEstAccepteeSansEmailAvantCloture() throws Exception {
        CandidatureResponse response = soumettre(2L, 2L, 1L, 1L, 0, false);

        assertEquals(StatutCandidature.ACCEPTEE, response.statut());
        verifierStatutSauvegardeSansNotification(StatutCandidature.ACCEPTEE);
    }

    @Test
    void candidatureEstRefuseeQuandLeQuotaEstAtteintSansEmailAvantCloture() throws Exception {
        CandidatureResponse response = soumettre(2L, 2L, 1L, 1L, 1, false);

        assertEquals(StatutCandidature.REFUSEE, response.statut());
        verifierStatutSauvegardeSansNotification(StatutCandidature.REFUSEE);
    }

    @Test
    void candidatureEstRefuseeQuandLeNiveauNeCorrespondPasSansEmailAvantCloture() throws Exception {
        CandidatureResponse response = soumettre(1L, 2L, 1L, 1L, 0, false);

        assertEquals(StatutCandidature.REFUSEE, response.statut());
        verifierStatutSauvegardeSansNotification(StatutCandidature.REFUSEE);
    }

    @Test
    void candidatureEstRefuseeQuandLesCompetencesNeCorrespondentPasSansEmailAvantCloture() throws Exception {
        CandidatureResponse response = soumettre(2L, 2L, 1L, 2L, 0, false);

        assertEquals(StatutCandidature.REFUSEE, response.statut());
        verifierStatutSauvegardeSansNotification(StatutCandidature.REFUSEE);
    }

    @Test
    void candidatureApresLaDateDeDebutEstInterdite() throws Exception {
        ProjetStage projet = new ProjetStage();
        projet.setId(10L);
        projet.setTitre("Projet de test");
        projet.setDateDebut(LocalDate.now().minusDays(1));
        projet.setDateFin(LocalDate.now().plusMonths(1));
        projet.setNombrePlaces(1);
        projet.setValide(true);

        when(cv.isEmpty()).thenReturn(false);
        when(cv.getSize()).thenReturn(5L);
        when(cv.getOriginalFilename()).thenReturn("cv.pdf");
        when(cv.getBytes()).thenReturn("%PDF-".getBytes());
        when(projetRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(projet));

        CandidatureRequest request = new CandidatureRequest(
                "Candidat Test",
                "candidat@example.com",
                "12345678",
                10L,
                2L,
                new HashSet<>(Set.of(1L)));

        assertThrows(BusinessException.class, () -> candidatureService.soumettre(request, cv));
    }

    @Test
    void candidatureSurProjetNonValideEstInterdite() throws Exception {
        ProjetStage projet = new ProjetStage();
        projet.setId(10L);
        projet.setTitre("Projet non validé");
        projet.setNombrePlaces(1);
        projet.setValide(false);

        when(cv.isEmpty()).thenReturn(false);
        when(cv.getSize()).thenReturn(5L);
        when(cv.getOriginalFilename()).thenReturn("cv.pdf");
        when(cv.getBytes()).thenReturn("%PDF-".getBytes());
        when(projetRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(projet));

        CandidatureRequest request = new CandidatureRequest(
                "Candidat Test",
                "candidat@example.com",
                "12345678",
                10L,
                2L,
                new HashSet<>(Set.of(1L)));

        assertThrows(BusinessException.class, () -> candidatureService.soumettre(request, cv));
    }

    private CandidatureResponse soumettre(
            Long niveauSouhaiteId,
            Long niveauCandidatId,
            Long competenceRequiseId,
            Long competenceCandidatId,
            long placesOccupees,
            boolean stageTermine) throws Exception {
        ProjetStage projet = new ProjetStage();
        projet.setId(10L);
        projet.setTitre("Projet de test");
        projet.setDateDebut(stageTermine ? LocalDate.now().minusMonths(2) : LocalDate.now().plusMonths(1));
        projet.setDateFin(stageTermine ? LocalDate.now().minusDays(1) : LocalDate.now().plusMonths(4));
        projet.setNombrePlaces(1);
        projet.setValide(true);
        projet.setNiveauxSouhaites(Set.of(niveau(niveauSouhaiteId, "LICENCE")));
        projet.setCompetences(List.of(competenceProjet(competence(competenceRequiseId))));

        NiveauEtudes niveauCandidat = niveau(niveauCandidatId, "MASTERE");
        Competence competenceCandidat = competence(competenceCandidatId);

        when(cv.isEmpty()).thenReturn(false);
        when(cv.getSize()).thenReturn(5L);
        when(cv.getOriginalFilename()).thenReturn("cv.pdf");
        when(cv.getBytes()).thenReturn("%PDF-".getBytes());
        when(projetRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(projet));
        when(candidatureRepository.existsByEmailAndProjetId("candidat@example.com", 10L)).thenReturn(false);
        when(candidatureRepository.countByProjetIdAndStatut(10L, StatutCandidature.ACCEPTEE))
                .thenReturn(placesOccupees);
        when(niveauRepository.findById(niveauCandidatId)).thenReturn(Optional.of(niveauCandidat));
        when(competenceRepository.findAllById(Set.of(competenceCandidatId)))
                .thenReturn(List.of(competenceCandidat));
        when(candidatureRepository.save(any(Candidature.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        CandidatureRequest request = new CandidatureRequest(
                "Candidat Test",
                "candidat@example.com",
                "12345678",
                10L,
                niveauCandidatId,
                new HashSet<>(Set.of(competenceCandidatId)));

        return candidatureService.soumettre(request, cv);
    }

    private void verifierStatutSauvegardeSansNotification(StatutCandidature statut) {
        ArgumentCaptor<Candidature> candidature = ArgumentCaptor.forClass(Candidature.class);
        verify(candidatureRepository).save(candidature.capture());
        assertEquals(statut, candidature.getValue().getStatut());
        verify(candidatureEmailService, never())
                .envoyerNotificationStatut(any(Candidature.class));
    }

    private static NiveauEtudes niveau(Long id, String libelle) {
        NiveauEtudes niveau = new NiveauEtudes();
        niveau.setId(id);
        niveau.setNiveau(libelle);
        return niveau;
    }

    private static Competence competence(Long id) {
        Competence competence = new Competence();
        competence.setId(id);
        competence.setLibelle("Compétence " + id);
        return competence;
    }

    private static CompetenceProjet competenceProjet(Competence competence) {
        CompetenceProjet lien = new CompetenceProjet();
        lien.setCompetence(competence);
        lien.setPoids(1);
        return lien;
    }
}
