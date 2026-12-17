package com.devtec.gestionstages.controller;

import com.devtec.gestionstages.dto.LoginRequest;
import com.devtec.gestionstages.dto.LoginResponse;
import com.devtec.gestionstages.dto.ProfilModificationRequest;
import com.devtec.gestionstages.dto.ProfilResponse;
import com.devtec.gestionstages.security.UtilisateurConnecte;
import com.devtec.gestionstages.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @GetMapping("/profil")
    public ProfilResponse getProfil(@AuthenticationPrincipal UtilisateurConnecte utilisateur) {
        return authService.getProfil(utilisateur);
    }

    @PutMapping("/profil")
    public ProfilResponse modifierProfil(@AuthenticationPrincipal UtilisateurConnecte utilisateur,
                                         @Valid @RequestBody ProfilModificationRequest request) {
        return authService.modifierProfil(utilisateur, request);
    }
}