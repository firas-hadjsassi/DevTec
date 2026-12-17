package com.devtec.gestionstages.dto;

import com.devtec.gestionstages.entity.Role;

public record ProfilResponse(
        Long compteId,
        String login,
        Role role,
        String nom,
        String specialite,
        Long profilId,
        String token
) {}
