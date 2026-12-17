import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import ProfilPage from "./pages/ProfilPage";
import NotFoundPage from "./pages/NotFoundPage";
import CataloguePage from "./pages/candidat/CataloguePage";
import ProjetDetailPage from "./pages/candidat/ProjetDetailPage";
import CandidaturePage from "./pages/candidat/CandidaturePage";
import RhDashboard from "./pages/rh/RhDashboard";
import RhProjetsPage from "./pages/rh/ProjetsPage";
import CandidaturesPage from "./pages/rh/CandidaturesPage";
import StagiairesPage from "./pages/rh/StagiairesPage";
import ConventionsPage from "./pages/rh/ConventionsPage";
import ConventionDetailPage from "./pages/rh/ConventionDetailPage";
import MentorsPage from "./pages/rh/MentorsPage";
import MesProjetsPage from "./pages/mentor/MesProjetsPage";
import MentorStagiairesPage from "./pages/mentor/StagiairesPage";
import ProjetFormPage from "./pages/mentor/ProjetFormPage";
import ComptesPage from "./pages/admin/ComptesPage";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            {/* ----- Public : Candidat ----- */}
            <Route path="/" element={<CataloguePage />} />
            <Route path="/projets/:id" element={<ProjetDetailPage />} />
            <Route path="/candidater/:projetId" element={<CandidaturePage />} />
            <Route path="/login" element={<LoginPage />} />

            {/* ----- Service RH ----- */}
            <Route element={<ProtectedRoute roles={["RH"]} />}>
              <Route path="/rh" element={<RhDashboard />} />
              <Route path="/rh/projets" element={<RhProjetsPage />} />
              <Route path="/rh/candidatures" element={<CandidaturesPage />} />
              <Route path="/rh/stagiaires" element={<StagiairesPage />} />
              <Route path="/rh/conventions" element={<ConventionsPage />} />
              <Route path="/rh/conventions/:id" element={<ConventionDetailPage />} />
              <Route path="/rh/mentors" element={<MentorsPage />} />
            </Route>

            {/* ----- Mentor ----- */}
            <Route element={<ProtectedRoute roles={["MENTOR"]} />}>
              <Route path="/mentor/projets" element={<MesProjetsPage />} />
              <Route path="/mentor/stagiaires" element={<MentorStagiairesPage />} />
              <Route path="/mentor/projets/nouveau" element={<ProjetFormPage />} />
              <Route path="/mentor/projets/:id" element={<ProjetFormPage />} />
            </Route>

            {/* ----- Administrateur ----- */}
            <Route element={<ProtectedRoute roles={["ADMIN"]} />}>
              <Route path="/admin/comptes" element={<ComptesPage />} />
            </Route>

            {/* ----- Profil (commun à tous les rôles connectés) ----- */}
            <Route element={<ProtectedRoute roles={["ADMIN", "RH", "MENTOR"]} />}>
              <Route path="/profil" element={<ProfilPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}