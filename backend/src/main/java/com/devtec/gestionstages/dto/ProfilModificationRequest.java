package com.devtec.gestionstages.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProfilModificationRequest(
        @NotBlank(message = "Le login est obligatoire")
        @Size(max = 50)
        String login,

        @Size(max = 100)
        String nom,

        @Size(max = 100)
        String specialite,

        String motDePasseActuel,

        @Size(min = 4, message = "Le nouveau mot de passe doit contenir au moins 4 caractères")
        String nouveauMotDePasse
) {}
