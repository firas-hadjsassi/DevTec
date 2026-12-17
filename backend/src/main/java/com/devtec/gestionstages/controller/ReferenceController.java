package com.devtec.gestionstages.controller;

import com.devtec.gestionstages.dto.ReferenceResponse;
import com.devtec.gestionstages.dto.CompetenceRequest;
import com.devtec.gestionstages.service.ReferenceService;
import java.util.List;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Listes déroulantes : compétences et niveaux d'études (accès public). */
@RestController
@RequestMapping("/api/references")
@RequiredArgsConstructor
public class ReferenceController {

    private final ReferenceService referenceService;

    @GetMapping("/competences")
    public List<ReferenceResponse> getCompetences() {
        return referenceService.getCompetences();
    }

    @PostMapping("/competences")
    @ResponseStatus(HttpStatus.CREATED)
    public ReferenceResponse creerCompetence(@Valid @RequestBody CompetenceRequest request) {
        return referenceService.creerCompetence(request.libelle());
    }

    @DeleteMapping("/competences/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimerCompetence(@PathVariable Long id) {
        referenceService.supprimerCompetence(id);
    }

    @GetMapping("/niveaux")
    public List<ReferenceResponse> getNiveaux() {
        return referenceService.getNiveaux();
    }
}