package com.devtec.gestionstages.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
        name = "sous_tache_reference",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_sous_tache_reference_parent_libelle",
                columnNames = { "tache_reference_id", "libelle" }))
@Getter
@Setter
@NoArgsConstructor
public class SousTacheReference {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String libelle;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tache_reference_id", nullable = false)
    private TacheReference tacheReference;

    public SousTacheReference(String libelle) {
        this.libelle = libelle;
    }
}
