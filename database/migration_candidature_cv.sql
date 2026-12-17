USE gestion_stages;

ALTER TABLE candidature
    ADD COLUMN telephone VARCHAR(25) NULL,
    ADD COLUMN cv_filename VARCHAR(255) NULL,
    ADD COLUMN cv_contenu LONGBLOB NULL;
