package com.devtec.gestionstages.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.*;
import lombok.*;

@Entity
@Table(name = "projet_stage")
@Getter
@Setter
@NoArgsConstructor
public class ProjetStage {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, length = 150)
	private String titre;

	@Column(name = "date_debut")
	private LocalDate dateDebut;

	@Column(name = "date_fin")
	private LocalDate dateFin;

	@Column(name = "nombre_places", nullable = false)
	private int nombrePlaces;

	@Column(nullable = false)
	private boolean valide = false;

	/** Passe à true automatiquement (tâche planifiée) à la date de début du stage. */
	@Column(name = "candidatures_closes", nullable = false)
	private boolean candidaturesCloses = false;

	@Column(columnDefinition = "TEXT")
	private String objectifs;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "mentor_id", nullable = false)
	private Mentor mentor;

	@OneToMany(mappedBy = "projet", cascade = CascadeType.ALL, orphanRemoval = true)
	private List<Tache> taches = new ArrayList<>();

	@OneToMany(mappedBy = "projet", cascade = CascadeType.ALL, orphanRemoval = true)
	private List<CompetenceProjet> competences = new ArrayList<>();

	@ManyToMany
	@JoinTable(name = "projet_niveau", joinColumns = @JoinColumn(name = "projet_id"), inverseJoinColumns = @JoinColumn(name = "niveau_id"))
	private Set<NiveauEtudes> niveauxSouhaites = new HashSet<>();

	public void ajouterTache(Tache tache) {
		taches.add(tache);
		tache.setProjet(this);
	}

	public void retirerTache(Tache tache) {
		taches.remove(tache);
		tache.setProjet(null);
	}

	public void ajouterCompetence(Competence competence, int poids) {
		competences.add(new CompetenceProjet(competence, this, poids));
	}
}