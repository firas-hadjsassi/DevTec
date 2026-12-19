package com.devtec.gestionstages.repository;

import com.devtec.gestionstages.entity.Tache;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TacheRepository extends JpaRepository<Tache, Long> {

    List<Tache> findByProjetId(Long projetId);

    boolean existsByLibelleIgnoreCase(String libelle);
}