package com.devtec.gestionstages.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record MentorRequest(

        @NotBlank(message = "Le nom est obligatoire")
        @Size(max = 100)
        String nom,

        @Size(max = 100)
        String specialite,

        @NotBlank(message = "Le login est obligatoire")
        @Size(max = 50)
        String login,

        String mdp
) {}