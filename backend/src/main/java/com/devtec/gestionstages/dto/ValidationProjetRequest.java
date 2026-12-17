package com.devtec.gestionstages.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/** Requête de validation d'un projet par le service RH (seul le RH fixe les dates). */
public record ValidationProjetRequest(
        @NotNull(message = "La date de début est obligatoire")
        LocalDate dateDebut,

        @NotNull(message = "La date de fin est obligatoire")
        LocalDate dateFin
) {}
