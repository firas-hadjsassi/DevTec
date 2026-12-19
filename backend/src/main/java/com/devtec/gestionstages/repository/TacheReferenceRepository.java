package com.devtec.gestionstages.repository;

import com.devtec.gestionstages.entity.TacheReference;
import java.util.Optional;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TacheReferenceRepository extends JpaRepository<TacheReference, Long> {

    Optional<TacheReference> findByLibelleIgnoreCase(String libelle);

    @Query("select distinct t from TacheReference t left join fetch t.sousTaches order by t.libelle")
    List<TacheReference> findAllWithSousTaches();

    @Query("select distinct t from TacheReference t left join fetch t.sousTaches where t.id = :id")
    Optional<TacheReference> findByIdWithSousTaches(@Param("id") Long id);
}
