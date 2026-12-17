package com.devtec.gestionstages.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

public record ProjetStageRequest(

        @NotBlank(message = "Le titre est obligatoire")
        @Size(max = 150)
        String titre,

        /** Ignorées côté mentor : seul le service RH renseigne les dates lors de la validation. */
        LocalDate dateDebut,

        LocalDate dateFin,

        @NotNull(message = "Le nombre de places est obligatoire")
        @Positive(message = "Le nombre de places doit être supérieur à zéro")
        Integer nombrePlaces,

        String objectifs,

        Long mentorId,

        /** Multiplicité 1..* vers NiveauEtudes. */
        @NotEmpty(message = "Au moins un niveau d'études est requis")
        Set<Long> niveauIds,

        @Valid
        List<CompetencePoidsRequest> competences,

        List<@NotBlank String> taches
) {}