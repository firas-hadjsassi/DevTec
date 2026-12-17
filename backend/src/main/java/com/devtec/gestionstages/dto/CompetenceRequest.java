package com.devtec.gestionstages.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CompetenceRequest(
        @NotBlank @Size(max = 100) String libelle
) {}
