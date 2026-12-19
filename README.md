# DevTec — Système de gestion des stages

TP Génie Logiciel · LFI 3 · FSEG Sfax · 2026/2027

Application web qui centralise le processus de stage de DevTec : publication des projets,
dépôt et tri automatique des candidatures, conventions de stage, mentors et comptes.

| Couche | Technologie | Dossier |
|---|---|---|
| Base de données | MariaDB 10.4 (XAMPP, compatible MySQL), administrée avec MySQL Workbench | `database/` |
| Backend | Java 25, Spring Boot 4, Spring Data JPA (Hibernate 7), Spring Security + JWT, Lombok | `backend/` |
| Frontend | React 19, Vite, React Router 7, Axios | `frontend/` |
| Tests | JUnit 5, Mockito, AssertJ (45 tests) | `backend/src/test/` |

---

## 1. Structure du projet

```
Gestion_Stages/
├── README.md                    ← ce fichier
├── database/
│   └── gestion_stages.sql       ← tables + données de test (Annexes 1 et 2)
├── backend/                     ← projet Maven (Eclipse / Spring Tools)
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/devtec/gestionstages/
│       │   ├── BackendApplication.java
│       │   ├── entity/          ← classes du diagramme de classes (JPA)
│       │   ├── repository/      ← accès aux données (Spring Data)
│       │   ├── service/         ← règles métier (score, tri, numéro de convention…)
│       │   ├── controller/      ← API REST /api/...
│       │   ├── dto/             ← objets échangés avec React (records)
│       │   ├── security/        ← JWT, rôles, CORS
│       │   ├── exception/       ← erreurs JSON homogènes
│       │   └── config/          ← DataInitializer (hachage BCrypt au démarrage)
│       ├── main/resources/application.properties
│       └── test/java/.../service/ ← tests unitaires JUnit (question 5)
└── frontend/                    ← projet Vite (VS Code)
    ├── package.json
    └── src/
        ├── api/                 ← appels HTTP (un fichier par ressource)
        ├── context/             ← AuthContext (session, rôle)
        ├── components/          ← mise en page, menus, éléments réutilisables
        ├── pages/
        │   ├── candidat/        ← catalogue, fiche projet, candidature
        │   ├── rh/              ← candidatures, stagiaires, conventions, mentors
        │   ├── mentor/          ← mes projets, fiche projet
        │   └── admin/           ← comptes
        ├── styles/  utils/
        └── main.jsx  App.jsx
```

---

## 2. Correspondance avec la conception

### Diagramme de classes → tables → entités

| Classe UML | Table | Traduction |
|---|---|---|
| Compte (login, mdp) | `compte` | + `role` (ADMIN, RH, MENTOR) attribué par l'administrateur |
| AgentRH, Mentor | `agent_rh`, `mentor` | `compte_id UNIQUE` → multiplicité 0..1 ; {XOR, totalité} vérifié dans les services |
| ProjetStage | `projet_stage` | Mentor 1 — 0..* ProjetStage |
| Tâche | `tache` | **Composition** : `ON DELETE CASCADE` + `orphanRemoval` |
| CompetenceProjet (poids) | `competence_projet` | **Classe d'association**, clé primaire composée |
| ProjetStage — NiveauEtudes | `projet_niveau` | multiplicité 1..* |
| Candidature | `candidature` | `/score` **dérivé** : calculé en Java, jamais stocké |
| Candidature — Compétence | `candidature_competence` | multiplicité 1..* |
| «enumeration» StatutCandidature | colonne `statut` ENUM | EN_ATTENTE, ACCEPTEE, REFUSEE |
| ConventionStage (numero, dateCreation) | `convention_stage` | identifiant à **3 champs** (séquentiel, mois 1 ou 6, année) ; `numero` = colonne générée `NN-M-AAAA` |

### Diagramme de cas d'utilisation → écrans

| Acteur | Cas d'utilisation | Écran | API |
|---|---|---|---|
| Candidat | soumettre candidature | Catalogue → Fiche → Postuler | `POST /api/candidatures` (public) |
| Service RH | gérer stagiaires | Candidatures (tri par score), Stagiaires | `/api/candidatures/**` |
| Service RH | gérer conventions | Conventions (impression Annexe 2) | `/api/conventions/**` |
| Service RH | gérer mentors | Mentors | `/api/mentors/**` |
| Mentor | gérer projets et consulter ses stagiaires retenus | Mes projets, Stagiaires | `/api/projets/**`, `GET /api/candidatures/mes-stagiaires` |
| Administrateur | gérer comptes | Comptes utilisateurs | `/api/comptes/**` |
| RH, Mentor, Admin | «include» s'authentifier | Connexion | `POST /api/auth/login` → token JWT |

### Règles métier

- **Score (sur 100)** : 30 points si le niveau d'études fait partie des niveaux souhaités
  + 70 points × (somme des poids des compétences possédées / somme des poids requis).
- **Décision automatique** : le score sur 100 est calculé et affiché, mais les candidatures sont acceptées
  dans leur ordre d'arrivée jusqu'au nombre de places défini pour le projet. Une candidature reçue lorsque
  le quota est atteint ou après la date de fin du stage est refusée. Le statut est enregistré et le candidat
  est visible immédiatement par le RH. À la clôture du projet, le worker envoie à chaque candidat un email
  individuel correspondant à sa décision. Le RH ne modifie pas le statut.
- **Tri** : score décroissant, puis date de candidature (premier arrivé).
- **Candidatures** reçues jusqu'à la veille du début du stage ; une seule par email et par projet.
- **Convention** : uniquement pour une candidature acceptée, une seule par candidature ;
  session 1 (janvier) pour un stage débutant de janvier à mai, sinon 6 (juin).

---

## 3. Installation et lancement

**Prérequis** : XAMPP (MySQL démarré), MySQL Workbench, JDK 25, Spring Tools for Eclipse,
Node.js 20.19 ou plus récent, VS Code.

**Ordre de lancement :**

1. **Base de données** — MySQL Workbench → *File › Open SQL Script* → `database/gestion_stages.sql` → ⚡.
   Ce script contient le schéma complet et un jeu de test (projets, candidatures, conventions et
   CV PDF fictifs). Il supprime puis recrée la base `gestion_stages` : ne l'exécutez pas sur une
   base dont vous voulez conserver les données.
   Pour une base existante, exécuter uniquement le bloc **Référentiel des tâches et de leurs
   sous-tâches** à la fin de ce même fichier, sans lancer les commandes précédentes qui recréent la base.
   La dernière requête doit afficher `01-6-2026`.
2. **Backend** — Eclipse → *File › Import › Existing Maven Projects* → dossier `backend`.
   Renseigner `spring.datasource.password` dans `application.properties` si besoin,
   puis *Run As › Spring Boot App*.
   Attendu : `Started BackendApplication` et `4 mot(s) de passe haché(s) en BCrypt` (premier démarrage).
3. **Frontend** — VS Code → ouvrir le dossier `frontend` → terminal :
   ```
   npm install
   npm run dev
   ```
   Ouvrir **http://localhost:5173**.

**Tests** — Eclipse → clic droit sur `src/test/java` → *Run As › JUnit Test* → **45/45**.

---

## 4. Comptes de démonstration

| Login | Mot de passe | Rôle | Espace |
|---|---|---|---|
| `admin` | `admin123` | Administrateur | Comptes utilisateurs |
| `rh1` | `rh123` | Service RH (Sonia) | Vue d'ensemble, Candidatures, Stagiaires, Conventions, Mentors |
| `ahmed` | `mentor123` | Mentor (Ahmed) | Mes projets |
| `salma` | `mentor123` | Mentor (Salma) | Mes projets |

Les candidats n'ont pas de compte.

**Données fournies** : le projet *Application mobile* (juin 2026, candidatures closes)
avec Sirine (acceptée, convention `01-6-2026`) et Youssef (refusé selon son score) ; le projet *Migration vers Oracle*
(février 2027, candidatures ouvertes).

---

## 5. Scénario de démonstration

1. **Candidat** — postuler deux fois au projet *Oracle* avec des profils différents
   (un Mastère avec Python + Oracle, un Licence avec Python seul).
2. **Système** — calculer les scores Oracle, accepter ou refuser automatiquement, puis envoyer un e-mail au candidat
   (SMTP configuré).
3. **RH (`rh1`)** — *Stagiaires* → établir la convention du candidat accepté → ouvrir → *Imprimer*.
4. **Mentor (`salma`)** — modifier le poids d'une compétence du projet Oracle → le classement RH change.
5. **Admin** — créer un compte Mentor → il apparaît dans *Mentors* côté RH.
6. **Sécurité** — un mentor qui ouvre `/rh` est renvoyé vers son espace ; sans connexion → page de connexion.

---

## 6. Problèmes fréquents

| Symptôme | Solution |
|---|---|
| `Port 8080 was already in use` | Le backend tourne déjà (arrêter l'ancienne instance) |
| « Serveur injoignable » dans React | Démarrer le backend dans Eclipse |
| « Login ou mot de passe incorrect » | Utiliser les mots de passe du tableau ci-dessus ; relancer le script SQL puis le backend en cas de doute |
| Avertissement Hibernate « 5.5.5 … MariaDBDialect » | Normal avec MariaDB 10.4, sans conséquence |
| Avertissement « Mockito is currently self-attaching » | Normal avec Java 25, sans conséquence |

---

## 7. Limites

- Le diagramme de classes ne contient pas le prénom, l'adresse ni le téléphone des utilisateurs
  cités dans l'énoncé : ils ne sont pas gérés.
- Pas d'attribut « date limite » dans le diagramme : la clôture se fait la veille du début du stage.
- L'envoi des e-mails nécessite une configuration SMTP via les variables d'environnement
  `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` et éventuellement `MAIL_FROM`.
  Sous Windows PowerShell, configurez-les avant de démarrer le backend :
  ```powershell
  $env:MAIL_USERNAME="votre-adresse@gmail.com"
  $env:MAIL_PASSWORD="mot-de-passe-d-application"
  $env:MAIL_FROM="votre-adresse@gmail.com"
  .\mvnw.cmd spring-boot:run
  ```
  Pour Gmail, utilisez un mot de passe d'application et non le mot de passe normal du compte.
"# DevTec" 
