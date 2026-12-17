# DevTec — Gestion des stages (frontend React)

Interface web : catalogue public des stages, candidature en ligne, espace du service RH,
espace mentor et administration des comptes.

- React 19 + Vite, React Router 7, Axios
- CSS personnalisé (sans framework), mode clair et mode sombre
- API : backend Spring Boot sur `http://localhost:8080/api` (authentification JWT)

## Lancer

```bash
npm install     # une seule fois
npm run dev
```

Ouvrir `http://localhost:5173` (le backend doit être démarré).

Installation complète, comptes de démonstration et scénario de test :
voir le `README.md` à la racine du projet.

## Structure

```
src/
├── api/            axiosClient (token JWT, erreurs) + un fichier par ressource
├── components/     Layout, Navbar, Sidebar, PageHeader, ThemeToggle, Statut, Score…
├── context/        AuthContext (session, rôle, profil)
├── pages/
│   ├── candidat/   CataloguePage, ProjetDetailPage, CandidaturePage
│   ├── rh/         RhDashboard, CandidaturesPage, StagiairesPage, ConventionsPage,
│   │               ConventionDetailPage, MentorsPage
│   ├── mentor/     MesProjetsPage, ProjetFormPage
│   └── admin/      ComptesPage
├── styles/app.css  composants de l'interface
├── utils/format.js dates, durées, libellés
└── index.css       variables (couleurs des deux thèmes, polices)
```
"# DevTec" 
"# DevTec" 
