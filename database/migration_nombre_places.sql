ALTER TABLE projet_stage
    ADD COLUMN nombre_places INT NOT NULL DEFAULT 1,
    ADD CONSTRAINT chk_projet_nombre_places CHECK (nombre_places > 0);
