-- =====================================================================
--  Gestion des Stages - DevTec          (TP Génie Logiciel - LFI 3)
--  Étape 1 : modèle relationnel MySQL (tiré du diagramme de classes)
--  À exécuter dans MySQL Workbench : File > Open SQL Script > ⚡ Execute
-- =====================================================================

DROP DATABASE IF EXISTS gestion_stages;
CREATE DATABASE gestion_stages CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE gestion_stages;

-- ---------------------------------------------------------------------
-- Compte (login, mdp) + rôle attribué par l'administrateur
-- ---------------------------------------------------------------------
CREATE TABLE compte (
    id     BIGINT AUTO_INCREMENT PRIMARY KEY,
    login  VARCHAR(50)  NOT NULL UNIQUE,
    mdp    VARCHAR(255) NOT NULL,                 -- haché (BCrypt) côté Spring
    role   ENUM('ADMIN','RH','MENTOR') NOT NULL
);

-- ---------------------------------------------------------------------
-- AgentRH 0..1 ---- 1 Compte   et   Mentor 0..1 ---- 1 Compte
-- Contrainte {XOR, totalité} : un compte appartient à un AgentRH OU à
-- un Mentor (jamais aux deux). UNIQUE sur compte_id = côté 0..1 ;
-- l'exclusivité est garantie par le rôle du compte (vérifié dans le service).
-- ---------------------------------------------------------------------
CREATE TABLE agent_rh (
    id        BIGINT AUTO_INCREMENT PRIMARY KEY,
    nom       VARCHAR(100) NOT NULL,
    compte_id BIGINT NOT NULL UNIQUE,
    CONSTRAINT fk_agentrh_compte FOREIGN KEY (compte_id) REFERENCES compte(id) ON DELETE CASCADE
);

CREATE TABLE mentor (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    nom        VARCHAR(100) NOT NULL,
    specialite VARCHAR(100),
    compte_id  BIGINT NOT NULL UNIQUE,
    CONSTRAINT fk_mentor_compte FOREIGN KEY (compte_id) REFERENCES compte(id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- Compétence, NiveauEtudes
-- ---------------------------------------------------------------------
CREATE TABLE competence (
    id      BIGINT AUTO_INCREMENT PRIMARY KEY,
    libelle VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE niveau_etudes (
    id     BIGINT AUTO_INCREMENT PRIMARY KEY,
    niveau VARCHAR(50) NOT NULL UNIQUE           -- LICENCE, MASTERE, INGENIEUR
);

-- ---------------------------------------------------------------------
-- ProjetStage : Mentor 1 ---- 0..* ProjetStage
-- ---------------------------------------------------------------------
CREATE TABLE projet_stage (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    titre         VARCHAR(150) NOT NULL,
    date_debut    DATE NULL,
    date_fin      DATE NULL,
    nombre_places INT NOT NULL,
    valide        TINYINT(1) NOT NULL DEFAULT 0,
    objectifs     TEXT,
    mentor_id     BIGINT NOT NULL,
    CONSTRAINT fk_projet_mentor FOREIGN KEY (mentor_id) REFERENCES mentor(id),
    CONSTRAINT chk_projet_dates CHECK (date_debut IS NULL OR date_fin IS NULL OR date_fin > date_debut),
    CONSTRAINT chk_projet_nombre_places CHECK (nombre_places > 0)
);

-- ---------------------------------------------------------------------
-- Tâche : composition (losange plein) ProjetStage ◆---- 0..* Tâche
-- => ON DELETE CASCADE : la tâche n'existe pas sans son projet
-- ---------------------------------------------------------------------
CREATE TABLE tache (
    id        BIGINT AUTO_INCREMENT PRIMARY KEY,
    libelle   VARCHAR(200) NOT NULL,
    projet_id BIGINT NOT NULL,
    CONSTRAINT fk_tache_projet FOREIGN KEY (projet_id) REFERENCES projet_stage(id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- Classe d'association CompetenceProjet (poids)
-- Compétence 0..* ---- 0..* ProjetStage
-- ---------------------------------------------------------------------
CREATE TABLE competence_projet (
    competence_id BIGINT NOT NULL,
    projet_id     BIGINT NOT NULL,
    poids         INT NOT NULL DEFAULT 1,
    PRIMARY KEY (competence_id, projet_id),
    CONSTRAINT fk_cp_competence FOREIGN KEY (competence_id) REFERENCES competence(id) ON DELETE CASCADE,
    CONSTRAINT fk_cp_projet     FOREIGN KEY (projet_id)     REFERENCES projet_stage(id) ON DELETE CASCADE,
    CONSTRAINT chk_cp_poids CHECK (poids > 0)
);

-- ---------------------------------------------------------------------
-- Niveaux souhaités : ProjetStage 0..* ---- 1..* NiveauEtudes
-- ---------------------------------------------------------------------
CREATE TABLE projet_niveau (
    projet_id BIGINT NOT NULL,
    niveau_id BIGINT NOT NULL,
    PRIMARY KEY (projet_id, niveau_id),
    CONSTRAINT fk_pn_projet FOREIGN KEY (projet_id) REFERENCES projet_stage(id) ON DELETE CASCADE,
    CONSTRAINT fk_pn_niveau FOREIGN KEY (niveau_id) REFERENCES niveau_etudes(id)
);

-- ---------------------------------------------------------------------
-- Candidature
--   Candidature 0..* ---- 1 ProjetStage
--   Candidature 0..* ---- 1 NiveauEtudes
--   statut : «enumeration» StatutCandidature
--   /score : attribut DÉRIVÉ -> non stocké, calculé en Java (tri automatique)
-- ---------------------------------------------------------------------
CREATE TABLE candidature (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    nom_candidat      VARCHAR(100) NOT NULL,
    email             VARCHAR(150) NOT NULL,
    telephone         VARCHAR(25),
    cv_filename       VARCHAR(255),
    cv_contenu        LONGBLOB,
    date_candidature  DATE NOT NULL,
    statut            ENUM('EN_ATTENTE','ACCEPTEE','REFUSEE') NOT NULL DEFAULT 'EN_ATTENTE',
    projet_id         BIGINT NOT NULL,
    niveau_id         BIGINT NOT NULL,
    CONSTRAINT fk_cand_projet FOREIGN KEY (projet_id) REFERENCES projet_stage(id),
    CONSTRAINT fk_cand_niveau FOREIGN KEY (niveau_id) REFERENCES niveau_etudes(id),
    CONSTRAINT uq_cand_email_projet UNIQUE (email, projet_id)   -- 1 candidature par projet
);

-- Compétences du candidat : Candidature 0..* ---- 1..* Compétence
CREATE TABLE candidature_competence (
    candidature_id BIGINT NOT NULL,
    competence_id  BIGINT NOT NULL,
    PRIMARY KEY (candidature_id, competence_id),
    CONSTRAINT fk_cc_cand FOREIGN KEY (candidature_id) REFERENCES candidature(id) ON DELETE CASCADE,
    CONSTRAINT fk_cc_comp FOREIGN KEY (competence_id)  REFERENCES competence(id)
);

-- ---------------------------------------------------------------------
-- ConventionStage : Candidature 1 ---- 0..1 ConventionStage
-- Énoncé : identifiant unique composé de TROIS champs :
--   numéro séquentiel - mois de recrutement (1 ou 6) - année
-- Diagramme : attribut « numero » -> colonne générée (NN-M-AAAA, ex. 03-6-2026)
-- ---------------------------------------------------------------------
CREATE TABLE convention_stage (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    num_sequentiel INT      NOT NULL,
    mois           TINYINT  NOT NULL,
    annee          SMALLINT NOT NULL,
    -- 2 chiffres minimum (03), sans tronquer au-delà de 99 (100 reste 100)
    numero         VARCHAR(20) GENERATED ALWAYS AS
                   (CONCAT(IF(num_sequentiel < 10, CONCAT('0', num_sequentiel), num_sequentiel),
                           '-', mois, '-', annee)) STORED,
    date_creation  DATE NOT NULL,
    candidature_id BIGINT NOT NULL UNIQUE,
    CONSTRAINT fk_conv_cand FOREIGN KEY (candidature_id) REFERENCES candidature(id),
    CONSTRAINT uq_conv_identifiant UNIQUE (num_sequentiel, mois, annee),
    CONSTRAINT uq_conv_numero UNIQUE (numero),
    CONSTRAINT chk_conv_mois CHECK (mois IN (1, 6)),
    CONSTRAINT chk_conv_seq  CHECK (num_sequentiel > 0)
);

-- =====================================================================
--  Données de test
--  mdp en clair pour l'instant : à l'étape sécurité, Spring les
--  remplacera par leur version hachée (BCrypt) au démarrage.
-- =====================================================================
INSERT INTO compte (login, mdp, role) VALUES
  ('admin',  'admin1234',  'ADMIN'),
  ('rh1',    'rh1234',     'RH'),
  ('ahmed',  'mentor1234', 'MENTOR'),
  ('salma',  'mentor1234', 'MENTOR');

INSERT INTO agent_rh (nom, compte_id) VALUES ('Firas', 2);
INSERT INTO mentor (nom, specialite, compte_id) VALUES
  ('Ahmed', 'Développement mobile', 3),
  ('Salma', 'Bases de données',     4);

INSERT INTO niveau_etudes (niveau) VALUES ('LICENCE'), ('MASTERE'), ('INGENIEUR');

INSERT INTO competence (libelle) VALUES
 ('Développement mobile (Android/iOS)'), ('Design UI/UX'), ('API REST'),
 ('Python'), ('Oracle');

INSERT INTO projet_stage (titre, date_debut, date_fin, nombre_places, valide, objectifs, mentor_id) VALUES
 ('Développement d''une application mobile', '2026-06-01', '2026-09-30',
  1, 1, 'Créer une application mobile conviviale ; implémenter des fonctionnalités clés ; assurer la compatibilité multiplateforme', 1);

-- Projet à venir (session de janvier 2027) : permet de tester « soumettre candidature »,
-- car le backend refuse les candidatures pour un projet déjà commencé.
INSERT INTO projet_stage (titre, date_debut, date_fin, nombre_places, valide, objectifs, mentor_id) VALUES
 ('Migration de données vers Oracle', '2027-02-01', '2027-05-31',
  2, 1, 'Analyser la base existante et automatiser la migration avec Python', 2);

INSERT INTO tache (libelle, projet_id) VALUES
 ('Conception de l''interface utilisateur', 1),
 ('Développement Front-End', 1),
 ('Développement Back-End', 1),
 ('Test et déploiement', 1),
 ('Documentation', 1);

INSERT INTO tache (libelle, projet_id) VALUES
 ('Analyse de la base existante', 2),
 ('Scripts de migration Python', 2);

INSERT INTO competence_projet (competence_id, projet_id, poids) VALUES
 (1,1,3), (2,1,2), (3,1,2),
 (4,2,2), (5,2,3);
INSERT INTO projet_niveau (projet_id, niveau_id) VALUES
 (1,1), (1,3),          -- projet 1 : Licence, Ingénieur
 (2,2), (2,3);          -- projet 2 : Mastère, Ingénieur

INSERT INTO candidature (nom_candidat, email, date_candidature, projet_id, niveau_id) VALUES
 ('Sirine', 'sirine@gmail.com', '2026-05-10', 1, 1),
 ('Youssef', 'youssef@gmail.com', '2026-05-12', 1, 2);

INSERT INTO candidature_competence VALUES (1,1), (1,3), (2,4);

-- Sirine est retenue -> sa convention (Annexe 2) : numéro généré 01-6-2026
UPDATE candidature SET statut = 'ACCEPTEE' WHERE id = 1;
-- Youssef n'atteint pas le seuil d'acceptation selon les compétences du projet.
UPDATE candidature SET statut = 'REFUSEE' WHERE id = 2;
INSERT INTO convention_stage (num_sequentiel, mois, annee, date_creation, candidature_id)
VALUES (1, 6, 2026, '2026-05-25', 1);

SELECT numero FROM convention_stage;   -- doit afficher 01-6-2026
