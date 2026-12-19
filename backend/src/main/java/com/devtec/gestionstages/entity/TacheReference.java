package com.devtec.gestionstages.entity;

import jakarta.persistence.Column;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "tache_reference")
@Getter
@Setter
@NoArgsConstructor
public class TacheReference {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 200)
    private String libelle;

    @OneToMany(mappedBy = "tacheReference", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("libelle ASC")
    private List<SousTacheReference> sousTaches = new ArrayList<>();

    public TacheReference(String libelle) {
        this.libelle = libelle;
    }

    public void ajouterSousTache(String libelle) {
        SousTacheReference sousTache = new SousTacheReference(libelle);
        sousTaches.add(sousTache);
        sousTache.setTacheReference(this);
    }
}
