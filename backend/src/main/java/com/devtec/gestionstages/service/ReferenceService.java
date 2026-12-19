package com.devtec.gestionstages.service;

import com.devtec.gestionstages.dto.ReferenceResponse;
import com.devtec.gestionstages.dto.TacheReferenceResponse;
import com.devtec.gestionstages.entity.Competence;
import com.devtec.gestionstages.entity.SousTacheReference;
import com.devtec.gestionstages.entity.TacheReference;
import com.devtec.gestionstages.exception.BusinessException;
import com.devtec.gestionstages.exception.ResourceNotFoundException;
import com.devtec.gestionstages.repository.CandidatureRepository;
import com.devtec.gestionstages.repository.CompetenceRepository;
import com.devtec.gestionstages.repository.CompetenceProjetRepository;
import com.devtec.gestionstages.repository.NiveauEtudesRepository;
import com.devtec.gestionstages.repository.TacheReferenceRepository;
import com.devtec.gestionstages.repository.TacheRepository;
import com.devtec.gestionstages.repository.SousTacheReferenceRepository;
import java.util.Comparator;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Listes de référence : compétences, tâches et niveaux d'études. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReferenceService {

    private final CompetenceRepository competenceRepository;
    private final CompetenceProjetRepository competenceProjetRepository;
    private final CandidatureRepository candidatureRepository;
    private final NiveauEtudesRepository niveauEtudesRepository;
    private final TacheReferenceRepository tacheReferenceRepository;
    private final TacheRepository tacheRepository;
    private final SousTacheReferenceRepository sousTacheReferenceRepository;

    public List<ReferenceResponse> getCompetences() {
        return competenceRepository.findAll().stream()
                .map(c -> new ReferenceResponse(c.getId(), c.getLibelle()))
                .sorted(Comparator.comparing(ReferenceResponse::libelle))
                .toList();
    }

    @Transactional
    public ReferenceResponse creerCompetence(String libelle) {
        String libelleNormalise = libelle.trim();
        if (competenceRepository.findByLibelleIgnoreCase(libelleNormalise).isPresent()) {
            throw new BusinessException("Cette compétence existe déjà");
        }

        Competence competence = competenceRepository.save(new Competence(libelleNormalise));
        return new ReferenceResponse(competence.getId(), competence.getLibelle());
    }

    @Transactional
    public void supprimerCompetence(Long id) {
        Competence competence = competenceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Compétence", id));

        if (competenceProjetRepository.existsByCompetence_Id(id)
                || candidatureRepository.existsByCompetences_Id(id)) {
            throw new BusinessException("Impossible de supprimer cette compétence : elle est utilisée par un projet ou une candidature.");
        }

        competenceRepository.delete(competence);
    }

    public List<ReferenceResponse> getNiveaux() {
        return niveauEtudesRepository.findAll().stream()
                .map(n -> new ReferenceResponse(n.getId(), n.getNiveau()))
                .sorted(Comparator.comparing(ReferenceResponse::id))
                .toList();
    }

    public List<TacheReferenceResponse> getTaches() {
        return tacheReferenceRepository.findAllWithSousTaches().stream()
                .map(TacheReferenceResponse::from)
                .toList();
    }

    @Transactional
    public TacheReferenceResponse creerTache(String libelle) {
        String libelleNormalise = libelle.trim();
        if (tacheReferenceRepository.findByLibelleIgnoreCase(libelleNormalise).isPresent()) {
            throw new BusinessException("Cette tâche existe déjà");
        }

        TacheReference tache = tacheReferenceRepository.save(new TacheReference(libelleNormalise));
        return TacheReferenceResponse.from(tache);
    }

    @Transactional
    public void supprimerTache(Long id) {
        TacheReference tache = tacheReferenceRepository.findByIdWithSousTaches(id)
                .orElseThrow(() -> new ResourceNotFoundException("Tâche", id));

        boolean utilisee = tacheRepository.existsByLibelleIgnoreCase(tache.getLibelle())
                || tache.getSousTaches().stream()
                        .anyMatch(sousTache -> tacheRepository.existsByLibelleIgnoreCase(sousTache.getLibelle()));
        if (utilisee) {
            throw new BusinessException("Impossible de supprimer cette tâche : elle est utilisée par un projet.");
        }

        tacheReferenceRepository.delete(tache);
    }

    @Transactional
    public TacheReferenceResponse creerSousTache(Long tacheId, String libelle) {
        TacheReference tache = tacheReferenceRepository.findByIdWithSousTaches(tacheId)
                .orElseThrow(() -> new ResourceNotFoundException("Tâche", tacheId));
        String libelleNormalise = libelle.trim();
        boolean existe = tache.getSousTaches().stream()
                .anyMatch(sousTache -> sousTache.getLibelle().equalsIgnoreCase(libelleNormalise));
        if (existe) {
            throw new BusinessException("Cette sous-tâche existe déjà pour cette tâche");
        }

        tache.ajouterSousTache(libelleNormalise);
        return TacheReferenceResponse.from(tacheReferenceRepository.save(tache));
    }

    @Transactional
    public void supprimerSousTache(Long tacheId, Long sousTacheId) {
        SousTacheReference sousTache = sousTacheReferenceRepository
                .findByIdAndTacheReference_Id(sousTacheId, tacheId)
                .orElseThrow(() -> new ResourceNotFoundException("Sous-tâche", sousTacheId));

        if (tacheRepository.existsByLibelleIgnoreCase(sousTache.getLibelle())) {
            throw new BusinessException("Impossible de supprimer cette sous-tâche : elle est utilisée par un projet.");
        }

        sousTache.getTacheReference().getSousTaches().remove(sousTache);
    }
}