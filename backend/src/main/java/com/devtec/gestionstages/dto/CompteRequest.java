package com.devtec.gestionstages.dto;

import com.devtec.gestionstages.entity.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CompteRequest(

        @NotBlank(message = "Le login est obligatoire")
        @Size(max = 50)
        String login,

        @NotBlank(message = "Le mot de passe est obligatoire")
        @Size(min = 4, message = "Le mot de passe doit contenir au moins 4 caractères")
        String mdp,

        @NotNull(message = "Le rôle est obligatoire")
        Role role,

        String nom,

        String specialite
) {}