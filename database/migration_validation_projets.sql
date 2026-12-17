USE gestion_stages;

ALTER TABLE projet_stage
    MODIFY COLUMN date_debut DATE NULL,
    MODIFY COLUMN date_fin DATE NULL,
    ADD COLUMN valide TINYINT(1) NOT NULL DEFAULT 0 AFTER nombre_places;

-- Marque les projets déjà existants avec dates comme validés
UPDATE projet_stage
SET valide = 1
WHERE date_debut IS NOT NULL AND date_fin IS NOT NULL;
