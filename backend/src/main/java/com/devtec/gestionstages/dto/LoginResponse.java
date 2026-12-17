package com.devtec.gestionstages.dto;

import com.devtec.gestionstages.entity.Role;

public record LoginResponse(String token, String login, Role role, String nom, Long profilId) {}