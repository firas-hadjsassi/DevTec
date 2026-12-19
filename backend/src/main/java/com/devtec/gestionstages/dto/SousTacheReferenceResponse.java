package com.devtec.gestionstages.dto;

import com.devtec.gestionstages.entity.SousTacheReference;

public record SousTacheReferenceResponse(Long id, String libelle) {

    public static SousTacheReferenceResponse from(SousTacheReference sousTache) {
        return new SousTacheReferenceResponse(sousTache.getId(), sousTache.getLibelle());
    }
}
