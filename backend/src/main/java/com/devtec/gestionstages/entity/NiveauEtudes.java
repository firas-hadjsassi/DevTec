package com.devtec.gestionstages.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "niveau_etudes")
@Getter
@Setter
@NoArgsConstructor
public class NiveauEtudes {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, unique = true, length = 50)
	private String niveau;

	public NiveauEtudes(String niveau) {
		this.niveau = niveau;
	}
}