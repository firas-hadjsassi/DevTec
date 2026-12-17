package com.devtec.gestionstages.dto;

import com.devtec.gestionstages.entity.Role;

public record CompteResponse(Long id, String login, Role role, String nom) {}