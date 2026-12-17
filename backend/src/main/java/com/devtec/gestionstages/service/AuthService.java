package com.devtec.gestionstages.service;

import com.devtec.gestionstages.dto.LoginRequest;
import com.devtec.gestionstages.dto.LoginResponse;
import com.devtec.gestionstages.dto.ProfilModificationRequest;
import com.devtec.gestionstages.dto.ProfilResponse;
import com.devtec.gestionstages.entity.AgentRH;
import com.devtec.gestionstages.entity.Compte;
import com.devtec.gestionstages.entity.Mentor;
import com.devtec.gestionstages.exception.AuthentificationException;
import com.devtec.gestionstages.exception.BusinessException;
import com.devtec.gestionstages.exception.ResourceNotFoundException;
import com.devtec.gestionstages.repository.AgentRHRepository;
import com.devtec.gestionstages.repository.CompteRepository;
import com.devtec.gestionstages.repository.MentorRepository;
import com.devtec.gestionstages.security.UtilisateurConnecte;
import com.devtec.gestionstages.security.jwt.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Cas « s'authentifier » : vérifie login + mot de passe (BCrypt) et génère le token JWT. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AuthService {

    private final CompteRepository compteRepository;
    private final AgentRHRepository agentRHRepository;
    private final MentorRepository mentorRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public LoginResponse login(LoginRequest req) {
        Compte compte = compteRepository.findByLogin(req.login().trim())
                .filter(c -> passwordEncoder.matches(req.mdp(), c.getMdp()))
                .orElseThrow(() -> new AuthentificationException("Login ou mot de passe incorrect"));

        // {XOR} : le compte est lié à un AgentRH OU à un Mentor (aucun pour ADMIN)
        Long profilId = null;
        String nom;
        switch (compte.getRole()) {
            case RH -> {
                AgentRH agent = agentRHRepository.findByCompteId(compte.getId())
                        .orElseThrow(() -> new BusinessException("Compte RH sans agent RH associé"));
                profilId = agent.getId();
                nom = agent.getNom();
            }
            case MENTOR -> {
                Mentor mentor = mentorRepository.findByCompteId(compte.getId())
                        .orElseThrow(() -> new BusinessException("Compte MENTOR sans mentor associé"));
                profilId = mentor.getId();
                nom = mentor.getNom();
            }
            default -> nom = "Administrateur";
        }

        UtilisateurConnecte utilisateur =
                new UtilisateurConnecte(compte.getId(), compte.getLogin(), compte.getRole(), profilId);

        return new LoginResponse(jwtService.genererToken(utilisateur),
                compte.getLogin(), compte.getRole(), nom, profilId);
    }

    public ProfilResponse getProfil(UtilisateurConnecte utilisateur) {
        Compte compte = compteRepository.findById(utilisateur.compteId())
                .orElseThrow(() -> new ResourceNotFoundException("Compte", utilisateur.compteId()));
        return construireProfil(compte, null);
    }

    @Transactional
    public ProfilResponse modifierProfil(UtilisateurConnecte utilisateur, ProfilModificationRequest req) {
        Compte compte = compteRepository.findById(utilisateur.compteId())
                .orElseThrow(() -> new ResourceNotFoundException("Compte", utilisateur.compteId()));

        String nouveauLogin = req.login().trim();
        if (!compte.getLogin().equals(nouveauLogin) && compteRepository.existsByLogin(nouveauLogin)) {
            throw new BusinessException("Le login « " + nouveauLogin + " » est déjà utilisé");
        }
        compte.setLogin(nouveauLogin);

        switch (compte.getRole()) {
            case RH -> {
                if (req.nom() == null || req.nom().isBlank()) {
                    throw new BusinessException("Le nom est obligatoire");
                }
                AgentRH agent = agentRHRepository.findByCompteId(compte.getId())
                        .orElseThrow(() -> new BusinessException("Compte RH sans agent RH associé"));
                agent.setNom(req.nom().trim());
            }
            case MENTOR -> {
                if (req.nom() == null || req.nom().isBlank()) {
                    throw new BusinessException("Le nom est obligatoire");
                }
                Mentor mentor = mentorRepository.findByCompteId(compte.getId())
                        .orElseThrow(() -> new BusinessException("Compte MENTOR sans mentor associé"));
                mentor.setNom(req.nom().trim());
                mentor.setSpecialite(req.specialite() == null || req.specialite().isBlank()
                        ? null
                        : req.specialite().trim());
            }
            case ADMIN -> {
                // Un compte ADMIN n'a que login et mot de passe
            }
        }

        if (req.nouveauMotDePasse() != null && !req.nouveauMotDePasse().isBlank()) {
            if (req.motDePasseActuel() == null
                    || !passwordEncoder.matches(req.motDePasseActuel(), compte.getMdp())) {
                throw new BusinessException("Le mot de passe actuel est incorrect");
            }
            compte.setMdp(passwordEncoder.encode(req.nouveauMotDePasse()));
        }

        ProfilResponse sansToken = construireProfil(compte, null);
        UtilisateurConnecte maj = new UtilisateurConnecte(
                compte.getId(), compte.getLogin(), compte.getRole(), sansToken.profilId());
        return construireProfil(compte, jwtService.genererToken(maj));
    }

    private ProfilResponse construireProfil(Compte compte, String token) {
        Long profilId = null;
        String nom;
        String specialite = null;
        switch (compte.getRole()) {
            case RH -> {
                AgentRH agent = agentRHRepository.findByCompteId(compte.getId())
                        .orElseThrow(() -> new BusinessException("Compte RH sans agent RH associé"));
                profilId = agent.getId();
                nom = agent.getNom();
            }
            case MENTOR -> {
                Mentor mentor = mentorRepository.findByCompteId(compte.getId())
                        .orElseThrow(() -> new BusinessException("Compte MENTOR sans mentor associé"));
                profilId = mentor.getId();
                nom = mentor.getNom();
                specialite = mentor.getSpecialite();
            }
            default -> nom = "Administrateur";
        }
        return new ProfilResponse(compte.getId(), compte.getLogin(), compte.getRole(), nom, specialite, profilId, token);
    }
}