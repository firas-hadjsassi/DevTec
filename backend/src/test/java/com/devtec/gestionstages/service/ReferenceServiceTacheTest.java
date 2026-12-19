package com.devtec.gestionstages.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.devtec.gestionstages.entity.TacheReference;
import com.devtec.gestionstages.entity.SousTacheReference;
import com.devtec.gestionstages.exception.BusinessException;
import com.devtec.gestionstages.repository.CandidatureRepository;
import com.devtec.gestionstages.repository.CompetenceProjetRepository;
import com.devtec.gestionstages.repository.CompetenceRepository;
import com.devtec.gestionstages.repository.NiveauEtudesRepository;
import com.devtec.gestionstages.repository.SousTacheReferenceRepository;
import com.devtec.gestionstages.repository.TacheReferenceRepository;
import com.devtec.gestionstages.repository.TacheRepository;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ReferenceServiceTacheTest {

    @Mock
    private CompetenceRepository competenceRepository;

    @Mock
    private CompetenceProjetRepository competenceProjetRepository;

    @Mock
    private CandidatureRepository candidatureRepository;

    @Mock
    private NiveauEtudesRepository niveauEtudesRepository;

    @Mock
    private TacheReferenceRepository tacheReferenceRepository;

    @Mock
    private TacheRepository tacheRepository;

    @Mock
    private SousTacheReferenceRepository sousTacheReferenceRepository;

    @InjectMocks
    private ReferenceService referenceService;

    @Test
    void ajouteUneTacheAuReferentielApresNormalisation() {
        when(tacheReferenceRepository.findByLibelleIgnoreCase("Développer une API"))
                .thenReturn(Optional.empty());
        when(tacheReferenceRepository.save(any(TacheReference.class)))
                .thenAnswer(invocation -> {
                    TacheReference tache = invocation.getArgument(0);
                    tache.setId(5L);
                    return tache;
                });

        var resultat = referenceService.creerTache("  Développer une API  ");

        assertEquals(5L, resultat.id());
        assertEquals("Développer une API", resultat.libelle());
        verify(tacheReferenceRepository).save(any(TacheReference.class));
    }

    @Test
    void refuseLeDoublonDansLeReferentiel() {
        when(tacheReferenceRepository.findByLibelleIgnoreCase("développer une api"))
                .thenReturn(Optional.of(new TacheReference("Développer une API")));

        assertThrows(BusinessException.class, () -> referenceService.creerTache(" développer une api "));

        verify(tacheReferenceRepository, never()).save(any(TacheReference.class));
    }

    @Test
    void empecheLaSuppressionDuneTacheUtiliseeParUnProjet() {
        TacheReference tache = new TacheReference("Développer une API");
        tache.setId(5L);
        when(tacheReferenceRepository.findByIdWithSousTaches(5L)).thenReturn(Optional.of(tache));
        when(tacheRepository.existsByLibelleIgnoreCase("Développer une API")).thenReturn(true);

        assertThrows(BusinessException.class, () -> referenceService.supprimerTache(5L));

        verify(tacheReferenceRepository, never()).delete(tache);
    }

    @Test
    void ajouteUneSousTacheAuBonParent() {
        TacheReference tache = new TacheReference("Développer une API");
        tache.setId(5L);
        when(tacheReferenceRepository.findByIdWithSousTaches(5L)).thenReturn(Optional.of(tache));
        when(tacheReferenceRepository.save(tache)).thenReturn(tache);

        var resultat = referenceService.creerSousTache(5L, "Créer les endpoints");

        assertEquals("Développer une API", resultat.libelle());
        assertEquals("Créer les endpoints", resultat.sousTaches().get(0).libelle());
        verify(tacheReferenceRepository).save(tache);
    }

    @Test
    void empecheLaSuppressionDuneSousTacheUtiliseeParUnProjet() {
        TacheReference tache = new TacheReference("Développer une API");
        tache.setId(5L);
        tache.ajouterSousTache("Créer les endpoints");
        SousTacheReference sousTache = tache.getSousTaches().get(0);
        sousTache.setId(8L);
        when(sousTacheReferenceRepository.findByIdAndTacheReference_Id(8L, 5L))
                .thenReturn(Optional.of(sousTache));
        when(tacheRepository.existsByLibelleIgnoreCase("Créer les endpoints")).thenReturn(true);

        assertThrows(BusinessException.class, () -> referenceService.supprimerSousTache(5L, 8L));

        assertEquals(1, tache.getSousTaches().size());
    }
}
