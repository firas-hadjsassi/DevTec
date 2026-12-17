package com.devtec.gestionstages.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.devtec.gestionstages.entity.Candidature;
import com.devtec.gestionstages.entity.Mentor;
import com.devtec.gestionstages.entity.NiveauEtudes;
import com.devtec.gestionstages.entity.ProjetStage;
import com.devtec.gestionstages.entity.StatutCandidature;
import com.devtec.gestionstages.repository.CandidatureRepository;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class CandidatureServiceMentorTest {

    @Mock
    private CandidatureRepository candidatureRepository;

    @Mock
    private com.devtec.gestionstages.repository.ProjetStageRepository projetRepository;

    @Mock
    private com.devtec.gestionstages.repository.NiveauEtudesRepository niveauRepository;

    @Mock
    private com.devtec.gestionstages.repository.CompetenceRepository competenceRepository;

    @Mock
    private CandidatureEmailService candidatureEmailService;

    @InjectMocks
    private CandidatureService candidatureService;

    @Test
    void findAcceptedByMentor_returnsAcceptedCandidatesForThatMentor() {
        Mentor mentor = new Mentor();
        mentor.setId(7L);
        ProjetStage projet = new ProjetStage();
        projet.setId(12L);
        projet.setTitre("Développement Web");
        projet.setMentor(mentor);
        projet.setNiveauxSouhaites(java.util.Set.of());
        projet.setCompetences(List.of());
        NiveauEtudes niveau = new NiveauEtudes();
        niveau.setNiveau("LICENCE");
        Candidature candidature = new Candidature();
        candidature.setId(3L);
        candidature.setNomCandidat("Salma Ben Ali");
        candidature.setEmail("salma@example.com");
        candidature.setProjet(projet);
        candidature.setNiveau(niveau);
        candidature.setCompetences(java.util.Set.of());

        when(candidatureRepository.findByProjet_Mentor_IdAndStatut(7L, StatutCandidature.ACCEPTEE))
                .thenReturn(List.of(candidature));

        var result = candidatureService.findAcceptedByMentor(7L);

        assertEquals(1, result.size());
        assertEquals("Salma Ben Ali", result.get(0).nomCandidat());
        assertEquals("Développement Web", result.get(0).projetTitre());
        verify(candidatureRepository).findByProjet_Mentor_IdAndStatut(7L, StatutCandidature.ACCEPTEE);
    }
}
