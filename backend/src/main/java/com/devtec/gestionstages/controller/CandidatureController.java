package com.devtec.gestionstages.controller;

import com.devtec.gestionstages.dto.CandidatureRequest;
import com.devtec.gestionstages.dto.CandidatureResponse;
import com.devtec.gestionstages.entity.StatutCandidature;
import com.devtec.gestionstages.security.UtilisateurConnecte;
import com.devtec.gestionstages.service.CandidatureService;
import jakarta.validation.Valid;
import java.nio.charset.StandardCharsets;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ContentDisposition;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Cas « soumettre candidature » (Candidat) et « gérer stagiaires » (Service RH).
 *   POST /api/candidatures                         soumettre (public)
 *   GET  /api/candidatures?projetId=&statut=       lister (RH)
 *   GET  /api/candidatures/mes-stagiaires          stagiaires acceptés du mentor connecté
 *   GET  /api/candidatures/projet/{projetId}/tri   tri automatique par score (RH)
 */
@RestController
@RequestMapping("/api/candidatures")
@RequiredArgsConstructor
public class CandidatureController {

    private final CandidatureService candidatureService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CandidatureResponse soumettre(@Valid @RequestPart("candidature") CandidatureRequest request,
                                         @RequestPart("cv") MultipartFile cv) {
        return candidatureService.soumettre(request, cv);
    }

    @GetMapping("/{id}/cv")
    public ResponseEntity<byte[]> telechargerCv(@PathVariable Long id) {
        var candidature = candidatureService.getCv(id);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(candidature.getCvFilename(), StandardCharsets.UTF_8)
                        .build().toString())
                .body(candidature.getCvContenu());
    }

    @GetMapping
    public List<CandidatureResponse> findAll(@RequestParam(required = false) Long projetId,
                                             @RequestParam(required = false) StatutCandidature statut) {
        return candidatureService.findAll(projetId, statut);
    }

    @GetMapping("/mes-stagiaires")
    public List<CandidatureResponse> mesStagiaires(@AuthenticationPrincipal UtilisateurConnecte mentor) {
        return candidatureService.findAcceptedByMentor(mentor.profilId());
    }

    @GetMapping("/projet/{projetId}/tri")
    public List<CandidatureResponse> trierParScore(@PathVariable Long projetId) {
        return candidatureService.trierParScore(projetId);
    }

}