package com.devtec.gestionstages.dto;

import com.devtec.gestionstages.entity.SousTacheReference;
import com.devtec.gestionstages.entity.TacheReference;
import java.util.List;

public record TacheReferenceResponse(Long id, String libelle, List<SousTacheReferenceResponse> sousTaches) {

    public static TacheReferenceResponse from(TacheReference tache) {
        return new TacheReferenceResponse(
                tache.getId(),
                tache.getLibelle(),
                tache.getSousTaches().stream()
                        .sorted(java.util.Comparator.comparing(SousTacheReference::getLibelle))
                        .map(SousTacheReferenceResponse::from)
                        .toList());
    }
}
