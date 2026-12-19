package com.devtec.gestionstages.repository;

import com.devtec.gestionstages.entity.SousTacheReference;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SousTacheReferenceRepository extends JpaRepository<SousTacheReference, Long> {

    Optional<SousTacheReference> findByIdAndTacheReference_Id(Long id, Long tacheReferenceId);
}
