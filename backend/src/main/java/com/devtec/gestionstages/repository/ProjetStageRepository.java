package com.devtec.gestionstages.repository;

import com.devtec.gestionstages.entity.ProjetStage;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface ProjetStageRepository extends JpaRepository<ProjetStage, Long> {

    /** Projets encadrés par un mentor (Mentor 1 ---- 0..* ProjetStage). */
    List<ProjetStage> findByMentorId(Long mentorId);

    /** Projets validés par le service RH (visibles sur le catalogue public). */
    List<ProjetStage> findByValideTrue();

    /** Projets validés dont les candidatures sont encore ouvertes et dont la date de clôture est atteinte. */
    List<ProjetStage> findByValideTrueAndCandidaturesClosesFalseAndDateDebutLessThanEqual(LocalDate date);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from ProjetStage p where p.id = :id")
    Optional<ProjetStage> findByIdForUpdate(@Param("id") Long id);
}