package com.devtec.gestionstages.service;

import com.devtec.gestionstages.dto.CandidatureRequest;
import com.devtec.gestionstages.dto.CandidatureResponse;
import com.devtec.gestionstages.entity.Candidature;
import com.devtec.gestionstages.entity.Competence;
import com.devtec.gestionstages.entity.CompetenceProjet;
import com.devtec.gestionstages.entity.NiveauEtudes;
import com.devtec.gestionstages.entity.ProjetStage;
import com.devtec.gestionstages.entity.StatutCandidature;
import com.devtec.gestionstages.exception.BusinessException;
import com.devtec.gestionstages.exception.ResourceNotFoundException;
import com.devtec.gestionstages.repository.CandidatureRepository;
import com.devtec.gestionstages.repository.CompetenceRepository;
import com.devtec.gestionstages.repository.NiveauEtudesRepository;
import com.devtec.gestionstages.repository.ProjetStageRepository;
import java.io.IOException;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Soumission des candidatures et tri automatique (énoncé : tri selon le niveau d'études
 * et la correspondance avec les requis du projet).
 *
 * Calcul de l'attribut dérivé /score (sur 100) :
 *  - 30 points si le niveau d'études du candidat fait partie des niveaux souhaités du projet ;
 *  - 70 points répartis selon les compétences requises, au prorata de leur poids
 *    (somme des poids des compétences que le candidat possède / somme totale des poids).
 */
@Service
@RequiredArgsConstructor
@Transactional
public class CandidatureService {

    public static final double POINTS_NIVEAU = 30.0;
    public static final double POINTS_COMPETENCES = 70.0;

    private final CandidatureRepository candidatureRepository;
    private final ProjetStageRepository projetRepository;
    private final NiveauEtudesRepository niveauRepository;
    private final CompetenceRepository competenceRepository;
    private final CandidatureEmailService candidatureEmailService;

    // ------------------------------------------------------------------ Candidat

    /** Cas d'utilisation « soumettre candidature ». */
    public CandidatureResponse soumettre(CandidatureRequest req, MultipartFile cv) {
        byte[] cvContenu = lireCv(cv);
        ProjetStage projet = projetRepository.findByIdForUpdate(req.projetId())
                .orElseThrow(() -> new ResourceNotFoundException("Projet", req.projetId()));
        if (!projet.isValide() || projet.getDateDebut() == null || projet.getDateFin() == null) {
            throw new BusinessException("Ce projet n'est pas encore validé par le service RH");
        }
        LocalDate aujourdHui = LocalDate.now();

        boolean stageTermine = aujourdHui.isAfter(projet.getDateFin());
        if (!stageTermine && !aujourdHui.isBefore(projet.getDateDebut())) {
            throw new BusinessException("Les candidatures pour ce projet sont closes");
        }

        String email = req.email().trim().toLowerCase();
        if (candidatureRepository.existsByEmailAndProjetId(email, projet.getId())) {
            throw new BusinessException("Vous avez déjà postulé à ce projet avec cet email");
        }

        NiveauEtudes niveau = niveauRepository.findById(req.niveauId())
                .orElseThrow(() -> new ResourceNotFoundException("Niveau d'études", req.niveauId()));

        List<Competence> competences = competenceRepository.findAllById(req.competenceIds());
        if (competences.size() != req.competenceIds().size()) {
            throw new ResourceNotFoundException("Une des compétences est introuvable");
        }

        Candidature c = new Candidature();
        c.setNomCandidat(req.nomCandidat().trim());
        c.setEmail(email);
        c.setTelephone(req.telephone().trim());
        c.setCvFilename(nomFichierCv(cv));
        c.setCvContenu(cvContenu);
        c.setDateCandidature(aujourdHui);
        c.setProjet(projet);
        c.setNiveau(niveau);
        c.setCompetences(new HashSet<>(competences));

        c.setScore(calculerScore(c));
        boolean placesDisponibles = candidatureRepository
                .countByProjetIdAndStatut(projet.getId(), StatutCandidature.ACCEPTEE) < projet.getNombrePlaces();
        boolean profilCorrespond = correspondAuxBesoinsDuProjet(c);
        c.setStatut(!stageTermine && placesDisponibles && profilCorrespond
                ? StatutCandidature.ACCEPTEE
                : StatutCandidature.REFUSEE);
        c = candidatureRepository.save(c);
        notifierStatutApresCommit(c);
        return CandidatureResponse.from(c);
    }

    @Transactional(readOnly = true)
    public Candidature getCv(Long id) {
        Candidature candidature = candidatureRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Candidature", id));
        if (candidature.getCvContenu() == null) {
            throw new ResourceNotFoundException("CV de la candidature", id);
        }
        return candidature;
    }

    // ------------------------------------------------------------------ Service RH

    /** Liste filtrable par projet et/ou statut, triée par score décroissant puis date de candidature. */
    @Transactional(readOnly = true)
    public List<CandidatureResponse> findAll(Long projetId, StatutCandidature statut) {
        List<Candidature> candidatures = projetId != null
                ? candidatureRepository.findByProjetId(projetId)
                : candidatureRepository.findAll();

        candidatures.forEach(c -> c.setScore(calculerScore(c)));

        return candidatures.stream()
                .filter(c -> statut == null || c.getStatut() == statut)
                .sorted(Comparator.comparingDouble(Candidature::getScore).reversed()
                        .thenComparing(Candidature::getDateCandidature))
                .map(CandidatureResponse::from)
                .toList();
    }

    /** Candidatures acceptées pour les projets du mentor connecté, triées par score décroissant. */
    @Transactional(readOnly = true)
    public List<CandidatureResponse> findAcceptedByMentor(Long mentorId) {
        List<Candidature> candidatures = candidatureRepository
                .findByProjet_Mentor_IdAndStatut(mentorId, StatutCandidature.ACCEPTEE);
        return trier(candidatures).stream()
                .map(CandidatureResponse::from)
                .toList();
    }

    /** Tri automatique : score décroissant, puis date de candidature (premier arrivé). */
    @Transactional(readOnly = true)
    public List<CandidatureResponse> trierParScore(Long projetId) {
        if (!projetRepository.existsById(projetId)) {
            throw new ResourceNotFoundException("Projet", projetId);
        }
        return trier(candidatureRepository.findByProjetId(projetId)).stream()
                .map(CandidatureResponse::from)
                .toList();
    }

    // ------------------------------------------------------------------ Règles métier (testées avec JUnit)

    /**
     * Vérifie que le candidat répond aux besoins du projet :
     * - son niveau d'études fait partie des niveaux souhaités du projet ;
     * - il possède toutes les compétences requises par le projet.
     */
    public static boolean correspondAuxBesoinsDuProjet(Candidature c) {
        ProjetStage projet = c.getProjet();

        boolean niveauCorrespond = projet.getNiveauxSouhaites().stream()
                .anyMatch(n -> n.getId().equals(c.getNiveau().getId()));
        if (!niveauCorrespond) {
            return false;
        }

        Set<Long> competencesCandidat = new HashSet<>();
        c.getCompetences().forEach(comp -> competencesCandidat.add(comp.getId()));

        return projet.getCompetences().stream()
                .allMatch(cp -> competencesCandidat.contains(cp.getCompetence().getId()));
    }

    /** Calcule l'attribut dérivé /score d'une candidature (entre 0 et 100). */
    public static double calculerScore(Candidature c) {
        ProjetStage projet = c.getProjet();

        double score = 0;

        // 1. Niveau d'études
        boolean niveauSouhaite = projet.getNiveauxSouhaites().stream()
                .anyMatch(n -> n.getId().equals(c.getNiveau().getId()));
        if (niveauSouhaite) {
            score += POINTS_NIVEAU;
        }

        // 2. Compétences pondérées
        Set<Long> competencesCandidat = new HashSet<>();
        c.getCompetences().forEach(comp -> competencesCandidat.add(comp.getId()));

        int poidsTotal = 0;
        int poidsObtenu = 0;
        for (CompetenceProjet cp : projet.getCompetences()) {
            poidsTotal += cp.getPoids();
            if (competencesCandidat.contains(cp.getCompetence().getId())) {
                poidsObtenu += cp.getPoids();
            }
        }
        score += poidsTotal == 0
                ? POINTS_COMPETENCES
                : POINTS_COMPETENCES * poidsObtenu / poidsTotal;

        return Math.round(score * 10) / 10.0;            // arrondi à 0,1
    }

    /** Calcule le score de chaque candidature puis les classe. */
    public List<Candidature> trier(List<Candidature> candidatures) {
        candidatures.forEach(c -> c.setScore(calculerScore(c)));
        return candidatures.stream()
                .sorted(Comparator.comparingDouble(Candidature::getScore).reversed()
                        .thenComparing(Candidature::getDateCandidature))
                .toList();
    }

    // ------------------------------------------------------------------ Utilitaires

    private void notifierStatutApresCommit(Candidature candidature) {
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    candidatureEmailService.envoyerNotificationStatut(candidature);
                }
            });
            return;
        }
        candidatureEmailService.envoyerNotificationStatut(candidature);
    }

    private byte[] lireCv(MultipartFile cv) {
        if (cv == null || cv.isEmpty()) {
            throw new BusinessException("Le CV est obligatoire");
        }
        if (cv.getSize() > 5 * 1024 * 1024) {
            throw new BusinessException("Le CV ne doit pas dépasser 5 Mo");
        }
        String nomFichier = nomFichierCv(cv);
        if (nomFichier == null || !nomFichier.toLowerCase(Locale.ROOT).endsWith(".pdf")) {
            throw new BusinessException("Le CV doit être un fichier PDF");
        }
        try {
            byte[] contenu = cv.getBytes();
            if (contenu.length < 5
                    || contenu[0] != '%'
                    || contenu[1] != 'P'
                    || contenu[2] != 'D'
                    || contenu[3] != 'F'
                    || contenu[4] != '-') {
                throw new BusinessException("Le fichier fourni n'est pas un PDF valide");
            }
            return contenu;
        } catch (IOException ex) {
            throw new BusinessException("Impossible de lire le fichier CV");
        }
    }

    private String nomFichierCv(MultipartFile cv) {
        if (cv == null || cv.getOriginalFilename() == null) {
            return null;
        }
        String nom = cv.getOriginalFilename().replace('\\', '/');
        return nom.substring(nom.lastIndexOf('/') + 1);
    }
}