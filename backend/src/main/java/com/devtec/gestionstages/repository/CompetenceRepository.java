package com.devtec.gestionstages.repository;

import com.devtec.gestionstages.entity.Competence;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface CompetenceRepository extends JpaRepository<Competence, Long> {

    Optional<Competence> findByLibelleIgnoreCase(String libelle);
}