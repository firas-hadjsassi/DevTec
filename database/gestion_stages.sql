-- =====================================================================
--  Gestion des Stages - DevTec          (TP Génie Logiciel - LFI 3)
--  Script UNIQUE : schéma complet + migrations intégrées + données de test
--  À exécuter dans MySQL Workbench : File > Open SQL Script > ⚡ Execute
--
--  Migrations intégrées dans ce fichier (ne plus les exécuter séparément) :
--    - migration_nombre_places.sql        -> projet_stage.nombre_places
--    - migration_candidature_cv.sql       -> candidature.telephone / cv_filename / cv_contenu
--    - migration_validation_projets.sql   -> projet_stage.valide (+ dates NULLables)
--    - migration_cloture_candidatures.sql -> projet_stage.candidatures_closes (+ rattrapage)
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
--   nombre_places        (migration_nombre_places)
--   valide, dates NULL   (migration_validation_projets)
--   candidatures_closes  (migration_cloture_candidatures)
-- ---------------------------------------------------------------------
CREATE TABLE projet_stage (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    titre               VARCHAR(150) NOT NULL,
    date_debut          DATE NULL,
    date_fin            DATE NULL,
    nombre_places       INT NOT NULL DEFAULT 1,
    valide              TINYINT(1) NOT NULL DEFAULT 0,
    candidatures_closes TINYINT(1) NOT NULL DEFAULT 0,
    objectifs           TEXT,
    mentor_id           BIGINT NOT NULL,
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
--   telephone, cv_filename, cv_contenu : (migration_candidature_cv)
-- ---------------------------------------------------------------------
CREATE TABLE candidature (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    nom_candidat      VARCHAR(100) NOT NULL,
    email             VARCHAR(150) NOT NULL,
    telephone         VARCHAR(25) NULL,
    cv_filename       VARCHAR(255) NULL,
    cv_contenu        LONGBLOB NULL,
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

-- Projet à venir (session de février 2027) : permet de tester « soumettre candidature »,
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

-- =====================================================================
--  Données de test SUPPLÉMENTAIRES (ajoutées à la suite des données ci-dessus)
--  Comptes : rh2/rh1234 (RH) ; karim, ines, nour / mentor1234 (MENTOR)
--  Sessions de recrutement : janvier 2027 et juin 2027
--  Projets 3 à 8 : 3 = clôturé (complet), 4 et 5 = ouverts, 6 et 7 = non
--  validés (7 sans dates), 8 = projet passé avec convention 01-1-2026
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Comptes, agent RH, mentors
-- ---------------------------------------------------------------------
INSERT INTO compte (id, login, mdp, role) VALUES
  (5, 'rh2',   'rh1234',     'RH'),
  (6, 'karim', 'mentor1234', 'MENTOR'),
  (7, 'ines',  'mentor1234', 'MENTOR'),
  (8, 'nour',  'mentor1234', 'MENTOR');

INSERT INTO agent_rh (id, nom, compte_id) VALUES
  (2, 'Mariem', 5);

INSERT INTO mentor (id, nom, specialite, compte_id) VALUES
  (3, 'Karim', 'Intelligence artificielle', 6),
  (4, 'Ines',  'Développement web',         7),
  (5, 'Nour',  'DevOps et cloud',           8);

-- ---------------------------------------------------------------------
-- 2. Compétences supplémentaires (ids 6 à 12)
--    (1 Mobile, 2 UI/UX, 3 API REST, 4 Python, 5 Oracle existent déjà)
-- ---------------------------------------------------------------------
INSERT INTO competence (id, libelle) VALUES
  (6,  'Java / Spring Boot'),
  (7,  'React'),
  (8,  'MySQL'),
  (9,  'Machine Learning'),
  (10, 'Docker / CI-CD'),
  (11, 'Tests unitaires (JUnit)'),
  (12, 'Analyse de données (Pandas)');

-- ---------------------------------------------------------------------
-- 3. Projets de stage (ids 3 à 8)
--    NiveauEtudes : 1 = LICENCE, 2 = MASTERE, 3 = INGENIEUR
--    3 : session janv. 2027, 2 places, candidatures CLÔTURÉES (examen en cours)
--    4 : session juin 2027, 2 places, ouvert
--    5 : session juin 2027, 1 place, ouvert
--    6 : NON validé (à valider par le RH), dates renseignées
--    7 : brouillon NON validé, dates NULL
--    8 : projet passé (janv.-avr. 2026), clôturé, convention déjà générée
-- ---------------------------------------------------------------------
INSERT INTO projet_stage
  (id, titre, date_debut, date_fin, nombre_places, valide, candidatures_closes, objectifs, mentor_id) VALUES
 (3, 'Plateforme e-commerce web', '2027-01-25', '2027-04-25', 2, 1, 1,
  'Concevoir un catalogue produits ; développer le panier et le paiement en ligne ; exposer une API REST sécurisée', 4),
 (4, 'Chatbot de support client', '2027-06-07', '2027-09-06', 2, 1, 0,
  'Entraîner un modèle de compréhension du langage ; intégrer le chatbot au site web ; mesurer la qualité des réponses', 3),
 (5, 'Pipeline CI/CD et conteneurisation', '2027-06-01', '2027-08-31', 1, 1, 0,
  'Conteneuriser les applications avec Docker ; automatiser les tests et le déploiement ; documenter la procédure', 5),
 (6, 'Tableau de bord Business Intelligence', '2027-02-15', '2027-05-15', 1, 0, 0,
  'Modéliser un entrepôt de données ; produire des indicateurs de suivi pour la direction', 2),
 (7, 'Application de gestion de bibliothèque', NULL, NULL, 1, 0, 0,
  'Gérer le catalogue, les emprunts et les retards des adhérents', 1),
 (8, 'Site vitrine pour PME', '2026-01-12', '2026-04-12', 1, 1, 1,
  'Réaliser un site vitrine responsive ; optimiser le référencement et la vitesse de chargement', 4);

-- Tâches (composition : supprimées avec le projet)
INSERT INTO tache (libelle, projet_id) VALUES
 ('Maquettes et charte graphique',        3),
 ('Catalogue et fiches produits',         3),
 ('Panier et paiement en ligne',          3),
 ('Tests et mise en production',          3),
 ('Collecte et nettoyage des données',    4),
 ('Entraînement du modèle',               4),
 ('Intégration au site web',              4),
 ('Évaluation et documentation',          4),
 ('Conteneurisation des applications',    5),
 ('Pipeline d''intégration continue',     5),
 ('Déploiement automatisé',               5),
 ('Modélisation de l''entrepôt de données', 6),
 ('Création des tableaux de bord',        6),
 ('Maquettes et charte graphique',        8),
 ('Développement du site',                8),
 ('Référencement et mise en ligne',       8);

-- Compétences requises + poids (classe d'association CompetenceProjet)
INSERT INTO competence_projet (competence_id, projet_id, poids) VALUES
 (7, 3, 3), (3, 3, 2), (8, 3, 2), (2, 3, 1),
 (4, 4, 3), (9, 4, 3), (12, 4, 2), (3, 4, 1),
 (10, 5, 3), (11, 5, 2), (6, 5, 1),
 (12, 6, 3), (8, 6, 2), (5, 6, 1),
 (6, 7, 3), (8, 7, 2),
 (7, 8, 2), (2, 8, 2);

-- Niveaux d'études souhaités
INSERT INTO projet_niveau (projet_id, niveau_id) VALUES
 (3, 1), (3, 3),
 (4, 2), (4, 3),
 (5, 2), (5, 3),
 (6, 2), (6, 3),
 (7, 1), (7, 2), (7, 3),
 (8, 1);

-- ---------------------------------------------------------------------
-- 4. Candidatures / stagiaires (ids 3 à 20)
--    Colonnes : id, nom, email, téléphone, date, statut, projet, niveau
--    (cv_filename / cv_contenu laissés NULL : à tester via le formulaire)
-- ---------------------------------------------------------------------
INSERT INTO candidature
  (id, nom_candidat, email, telephone, date_candidature, statut, projet_id, niveau_id) VALUES
 -- Projet 1 (mobile, juin 2026) : une place déjà prise par Sirine
 (20, 'Rim Abid',                   'rim.abid@gmail.com',           '+216 22 410 087', '2026-05-14', 'REFUSEE',    1, 3),

 -- Projet 3 (e-commerce, janv. 2027) : 2 places -> complet, 1 en attente
 (3,  'Mohamed Amine Trabelsi',     'amine.trabelsi@gmail.com',     '+216 20 123 456', '2026-11-20', 'ACCEPTEE',   3, 1),
 (4,  'Rania Ben Salah',            'rania.bensalah@gmail.com',     '+216 55 234 567', '2026-11-22', 'ACCEPTEE',   3, 3),
 (5,  'Yassine Karray',             'yassine.karray@gmail.com',     '+216 98 345 678', '2026-11-25', 'REFUSEE',    3, 1),
 (6,  'Oumaima Chaabane',           'oumaima.chaabane@gmail.com',   '+216 50 456 789', '2026-12-02', 'REFUSEE',    3, 2),
 (7,  'Hedi Mezghani',              'hedi.mezghani@gmail.com',      '+216 21 567 890', '2026-12-10', 'EN_ATTENTE', 3, 3),

 -- Projet 4 (chatbot IA, juin 2027) : ouvert, tous en attente
 (8,  'Ons Jlassi',                 'ons.jlassi@gmail.com',         '+216 22 678 901', '2026-12-05', 'EN_ATTENTE', 4, 2),
 (9,  'Fatma Zahra Ayadi',          'fatmazahra.ayadi@gmail.com',   '+216 53 789 012', '2026-12-07', 'EN_ATTENTE', 4, 3),
 (10, 'Skander Bouzid',             'skander.bouzid@gmail.com',     '+216 97 890 123', '2026-12-09', 'EN_ATTENTE', 4, 2),
 (11, 'Nada Hamdi',                 'nada.hamdi@gmail.com',         '+216 29 901 234', '2026-12-12', 'EN_ATTENTE', 4, 1),

 -- Projet 5 (CI/CD, juin 2027) : 1 place, 2 candidats en attente
 (12, 'Walid Chtourou',             'walid.chtourou@gmail.com',     '+216 54 012 345', '2026-12-11', 'EN_ATTENTE', 5, 3),
 (13, 'Mariem Elloumi',             'mariem.elloumi@gmail.com',     '+216 95 123 450', '2026-12-14', 'EN_ATTENTE', 5, 2),

 -- Projet 2 (migration Oracle, fév. 2027) : 2 places, 4 candidats en attente
 (14, 'Aymen Kammoun',              'aymen.kammoun@gmail.com',      '+216 23 234 501', '2026-12-03', 'EN_ATTENTE', 2, 2),
 (15, 'Lina Gharbi',                'lina.gharbi@gmail.com',        '+216 56 345 612', '2026-12-06', 'EN_ATTENTE', 2, 3),
 (16, 'Bilel Sassi',                'bilel.sassi@gmail.com',        '+216 99 456 723', '2026-12-08', 'EN_ATTENTE', 2, 1),
 (17, 'Ons Jlassi',                 'ons.jlassi@gmail.com',         '+216 22 678 901', '2026-12-13', 'EN_ATTENTE', 2, 2),

 -- Projet 8 (site vitrine, janv. 2026, terminé)
 (18, 'Emna Triki',                 'emna.triki@gmail.com',         '+216 24 567 834', '2025-12-10', 'ACCEPTEE',   8, 1),
 (19, 'Takwa Masmoudi',             'takwa.masmoudi@gmail.com',     '+216 51 678 945', '2025-12-12', 'REFUSEE',    8, 1);

-- Compétences déclarées par les candidats (Candidature 0..* ---- 1..* Compétence)
INSERT INTO candidature_competence (candidature_id, competence_id) VALUES
 (20, 1), (20, 2), (20, 3),
 (3, 7), (3, 3), (3, 8),
 (4, 7), (4, 3), (4, 8), (4, 2),
 (5, 2),
 (6, 7), (6, 3),
 (7, 3), (7, 8),
 (8, 4), (8, 9), (8, 12),
 (9, 4), (9, 9), (9, 3),
 (10, 4),
 (11, 4), (11, 12),
 (12, 10), (12, 11),
 (13, 10),
 (14, 4), (14, 5),
 (15, 5),
 (16, 4),
 (17, 4), (17, 5),
 (18, 7), (18, 2),
 (19, 2);

-- ---------------------------------------------------------------------
-- 5. Conventions de stage : numéro = NN-M-AAAA (mois = 1 ou 6)
--    -> 01-1-2027, 02-1-2027 et 01-1-2026 (01-6-2026 existe déjà)
-- ---------------------------------------------------------------------
INSERT INTO convention_stage (num_sequentiel, mois, annee, date_creation, candidature_id) VALUES
 (1, 1, 2027, '2026-12-14', 3),
 (2, 1, 2027, '2026-12-14', 4),
 (1, 1, 2026, '2025-12-20', 18);

-- ---------------------------------------------------------------------
-- Rattrapage (migration_cloture_candidatures) : clôturer les projets
-- validés dont la date de début est déjà atteinte
-- ---------------------------------------------------------------------
UPDATE projet_stage
   SET candidatures_closes = 1
 WHERE valide = 1 AND date_debut IS NOT NULL AND date_debut <= CURDATE();

SELECT numero FROM convention_stage;   -- doit afficher 01-6-2026 (puis 01-1-2027, 02-1-2027, 01-1-2026)

-- =====================================================================
-- Référentiel des tâches et de leurs sous-tâches
-- À exécuter seul sur une base existante : ce bloc est idempotent.
-- =====================================================================
USE gestion_stages;

CREATE TABLE IF NOT EXISTS tache_reference (
    id      BIGINT AUTO_INCREMENT PRIMARY KEY,
    libelle VARCHAR(200) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS sous_tache_reference (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    tache_reference_id BIGINT NOT NULL,
    libelle           VARCHAR(200) NOT NULL,
    CONSTRAINT uk_sous_tache_reference_parent_libelle UNIQUE (tache_reference_id, libelle),
    CONSTRAINT fk_sous_tache_reference_parent
        FOREIGN KEY (tache_reference_id) REFERENCES tache_reference(id) ON DELETE CASCADE
);

INSERT IGNORE INTO tache_reference (libelle)
SELECT DISTINCT TRIM(libelle)
FROM tache
WHERE libelle IS NOT NULL AND TRIM(libelle) <> '';

INSERT IGNORE INTO tache_reference (libelle) VALUES
('Analyser les besoins utilisateurs'),
('Concevoir les maquettes UI/UX'),
('Développer les API REST'),
('Écrire des tests unitaires'),
('Déployer l’application sur un serveur');

INSERT IGNORE INTO sous_tache_reference (tache_reference_id, libelle)
SELECT id, 'Recueillir les besoins métier'
FROM tache_reference WHERE libelle = 'Analyser les besoins utilisateurs'
UNION ALL
SELECT id, 'Définir les cas d’utilisation'
FROM tache_reference WHERE libelle = 'Analyser les besoins utilisateurs'
UNION ALL
SELECT id, 'Créer les wireframes'
FROM tache_reference WHERE libelle = 'Concevoir les maquettes UI/UX'
UNION ALL
SELECT id, 'Définir la charte graphique'
FROM tache_reference WHERE libelle = 'Concevoir les maquettes UI/UX'
UNION ALL
SELECT id, 'Créer les routes et contrôleurs'
FROM tache_reference WHERE libelle = 'Développer les API REST'
UNION ALL
SELECT id, 'Valider les entrées et les erreurs'
FROM tache_reference WHERE libelle = 'Développer les API REST'
UNION ALL
SELECT id, 'Tester les services'
FROM tache_reference WHERE libelle = 'Écrire des tests unitaires'
UNION ALL
SELECT id, 'Couvrir les cas limites'
FROM tache_reference WHERE libelle = 'Écrire des tests unitaires'
UNION ALL
SELECT id, 'Configurer l’environnement de production'
FROM tache_reference WHERE libelle = 'Déployer l’application sur un serveur'
UNION ALL
SELECT id, 'Vérifier le déploiement'
FROM tache_reference WHERE libelle = 'Déployer l’application sur un serveur';

USE gestion_stages;

INSERT IGNORE INTO tache_reference (libelle) VALUES
('Analyser les besoins des utilisateurs'),
('Rédiger les spécifications fonctionnelles'),
('Concevoir les maquettes UI/UX'),
('Modéliser la base de données'),
('Créer les tables et les relations SQL'),
('Développer les interfaces utilisateur'),
('Développer les API REST'),
('Intégrer le frontend avec le backend'),
('Mettre en place l’authentification'),
('Gérer les rôles et les autorisations'),
('Créer un tableau de bord de suivi'),
('Importer et nettoyer les données'),
('Écrire des tests unitaires'),
('Réaliser les tests d’intégration'),
('Corriger les anomalies détectées'),
('Améliorer les performances de l’application'),
('Déployer l’application sur un serveur'),
('Rédiger la documentation technique'),
('Préparer un guide utilisateur'),
('Présenter les résultats du projet');
