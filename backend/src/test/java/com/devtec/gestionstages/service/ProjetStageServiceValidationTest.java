package com.devtec.gestionstages.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.devtec.gestionstages.dto.ProjetStageRequest;
import com.devtec.gestionstages.dto.ProjetStageResponse;
import com.devtec.gestionstages.dto.ValidationProjetRequest;
import com.devtec.gestionstages.entity.Mentor;
import com.devtec.gestionstages.entity.NiveauEtudes;
import com.devtec.gestionstages.entity.ProjetStage;
import com.devtec.gestionstages.entity.StatutCandidature;
import com.devtec.gestionstages.exception.BusinessException;
import com.devtec.gestionstages.repository.CandidatureRepository;
import com.devtec.gestionstages.repository.CompetenceRepository;
import com.devtec.gestionstages.repository.MentorRepository;
import com.devtec.gestionstages.repository.NiveauEtudesRepository;
import com.devtec.gestionstages.repository.ProjetStageRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ProjetStageServiceValidationTest {

    @Mock
    private ProjetStageRepository projetRepository;

    @Mock
    private MentorRepository mentorRepository;

    @Mock
    private NiveauEtudesRepository niveauRepository;

    @Mock
    private CompetenceRepository competenceRepository;

    @Mock
    private CandidatureRepository candidatureRepository;

    @InjectMocks
    private ProjetStageService projetStageService;

    @Test
    void mentorCreeUnProjetNonValideSansDates() {
        Mentor mentor = mentor(1L, "Ahmed");
        NiveauEtudes licence = niveau(1L, "LICENCE");

        when(mentorRepository.findById(1L)).thenReturn(Optional.of(mentor));
        when(niveauRepository.findAllById(Set.of(1L))).thenReturn(List.of(licence));
        when(projetRepository.save(any(ProjetStage.class))).thenAnswer(inv -> {
            ProjetStage p = inv.getArgument(0);
            p.setId(5L);
            return p;
        });

        // Même si le client envoie des dates, elles sont ignorées à la création par un mentor
        ProjetStageRequest request = new ProjetStageRequest(
                "Plateforme IA",
                LocalDate.of(2027, 2, 1),
                LocalDate.of(2027, 5, 31),
                2,
                "Objectif test",
                1L,
                Set.of(1L),
                List.of(),
                List.of("Tâche 1"));

        ProjetStageResponse response = projetStageService.create(request);

        assertFalse(response.valide());
        assertNull(response.dateDebut());
        assertNull(response.dateFin());
        assertEquals(2, response.placesRestantes());
    }

    @Test
    void rhValideProjetEnFixantLesDates() {
        ProjetStage projet = projet(5L, false, null, null);
        when(projetRepository.findByIdForUpdate(5L)).thenReturn(Optional.of(projet));
        when(candidatureRepository.countByProjetIdAndStatut(5L, StatutCandidature.ACCEPTEE)).thenReturn(0L);

        LocalDate debut = LocalDate.of(2027, 2, 1);
        LocalDate fin = LocalDate.of(2027, 5, 31);
        ProjetStageResponse response = projetStageService.valider(5L, new ValidationProjetRequest(debut, fin));

        assertTrue(response.valide());
        assertEquals(debut, response.dateDebut());
        assertEquals(fin, response.dateFin());
        assertFalse(response.candidaturesCloses());
    }

    @Test
    void rhValideUnProjetDontLaDateDeDebutEstAtteinteAvecCandidaturesCloses() {
        ProjetStage projet = projet(5L, false, null, null);
        when(projetRepository.findByIdForUpdate(5L)).thenReturn(Optional.of(projet));
        when(candidatureRepository.countByProjetIdAndStatut(5L, StatutCandidature.ACCEPTEE)).thenReturn(0L);

        LocalDate debut = LocalDate.now().minusDays(1);
        ProjetStageResponse response = projetStageService.valider(
                5L, new ValidationProjetRequest(debut, debut.plusMonths(1)));

        assertTrue(response.candidaturesCloses());
    }

    @Test
    void rhNePeutPasValiderAvecDateFinAvantDateDebut() {
        ValidationProjetRequest req = new ValidationProjetRequest(
                LocalDate.of(2027, 6, 1),
                LocalDate.of(2027, 5, 1));

        assertThrows(BusinessException.class, () -> projetStageService.valider(5L, req));
    }

    @Test
    void cataloguePublicNeRenvoieQueLesProjetsValidesTandisQueRhVoitTout() {
        ProjetStage valide = projet(1L, true, LocalDate.of(2027, 2, 1), LocalDate.of(2027, 5, 31));
        ProjetStage enAttente = projet(2L, false, null, null);

        when(projetRepository.findByValideTrue()).thenReturn(List.of(valide));
        when(projetRepository.findAll()).thenReturn(List.of(valide, enAttente));
        when(candidatureRepository.countByProjetIdAndStatut(any(), any())).thenReturn(0L);

        List<ProjetStageResponse> publics = projetStageService.findAll();
        List<ProjetStageResponse> tousRh = projetStageService.findAllForRh();

        assertEquals(1, publics.size());
        assertTrue(publics.getFirst().valide());
        assertEquals(2, tousRh.size());
        assertFalse(tousRh.getFirst().valide());
    }

    private static Mentor mentor(Long id, String nom) {
        Mentor m = new Mentor();
        m.setId(id);
        m.setNom(nom);
        return m;
    }

    private static NiveauEtudes niveau(Long id, String libelle) {
        NiveauEtudes n = new NiveauEtudes();
        n.setId(id);
        n.setNiveau(libelle);
        return n;
    }

    private static ProjetStage projet(Long id, boolean valide, LocalDate debut, LocalDate fin) {
        ProjetStage p = new ProjetStage();
        p.setId(id);
        p.setTitre("Projet " + id);
        p.setNombrePlaces(2);
        p.setValide(valide);
        p.setDateDebut(debut);
        p.setDateFin(fin);
        p.setMentor(mentor(1L, "Ahmed"));
        p.setNiveauxSouhaites(Set.of(niveau(1L, "LICENCE")));
        return p;
    }
}
