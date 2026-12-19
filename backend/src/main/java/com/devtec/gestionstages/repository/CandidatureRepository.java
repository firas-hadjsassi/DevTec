package com.devtec.gestionstages.repository;

import com.devtec.gestionstages.entity.Candidature;
import com.devtec.gestionstages.entity.StatutCandidature;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CandidatureRepository extends JpaRepository<Candidature, Long> {

	List<Candidature> findByProjetId(Long projetId);

	@Query("select c from Candidature c join fetch c.projet "
			+ "where c.projet.id = :projetId and c.statut = :statut")
	List<Candidature> findByProjetIdAndStatutWithProjet(@Param("projetId") Long projetId,
			@Param("statut") StatutCandidature statut);

	List<Candidature> findByProjet_Mentor_IdAndStatut(Long mentorId, StatutCandidature statut);

	List<Candidature> findByStatut(StatutCandidature statut);

	long countByProjetIdAndStatut(Long projetId, StatutCandidature statut);

	/**
	 * Contrainte UNIQUE (email, projet_id) du script SQL : une seule candidature
	 * par projet.
	 */
	boolean existsByEmailAndProjetId(String email, Long projetId);

	boolean existsByCompetences_Id(Long competenceId);
}