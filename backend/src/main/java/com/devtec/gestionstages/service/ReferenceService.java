package com.devtec.gestionstages.service;

import com.devtec.gestionstages.dto.ReferenceResponse;
import com.devtec.gestionstages.entity.Competence;
import com.devtec.gestionstages.exception.BusinessException;
import com.devtec.gestionstages.exception.ResourceNotFoundException;
import com.devtec.gestionstages.repository.CandidatureRepository;
import com.devtec.gestionstages.repository.CompetenceRepository;
import com.devtec.gestionstages.repository.CompetenceProjetRepository;
import com.devtec.gestionstages.repository.NiveauEtudesRepository;
import java.util.Comparator;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Listes de référence : compétences et niveaux d'études. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReferenceService {

    private final CompetenceRepository competenceRepository;
    private final CompetenceProjetRepository competenceProjetRepository;
    private final CandidatureRepository candidatureRepository;
    private final NiveauEtudesRepository niveauEtudesRepository;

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
}