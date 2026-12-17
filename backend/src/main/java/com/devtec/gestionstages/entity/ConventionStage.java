package com.devtec.gestionstages.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import lombok.*;

@Entity
@Table(name = "convention_stage")
@Getter
@Setter
@NoArgsConstructor
public class ConventionStage {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "num_sequentiel", nullable = false)
	private Integer numSequentiel;

	@Column(nullable = false, columnDefinition = "TINYINT")
	private Integer mois;

	@Column(nullable = false, columnDefinition = "SMALLINT")
	private Integer annee;

	@Column(insertable = false, updatable = false, length = 20)
	private String numero;

	@Column(name = "date_creation", nullable = false)
	private LocalDate dateCreation;

	@OneToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "candidature_id", nullable = false, unique = true)
	private Candidature candidature;
}
