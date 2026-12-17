import { Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";

/**
 * Deux mises en page :
 *  - site public (candidats, visiteurs) : bandeau en haut ;
 *  - espace de travail (RH, mentor, administrateur) : barre latérale.
 */
export default function Layout() {
  const { user } = useAuth();

  if (user) {
    return (
      <div className="espace">
        <Sidebar />
        <main className="espace__contenu">
          <Outlet />
        </main>
      </div>
    );
  }

  return (
    <div className="site">
      <Navbar />
      <main className="site__contenu">
        <Outlet />
      </main>
      <footer className="site__pied">
        <span>DevTec — 123 Rue de l'Innovation, 3000 Sfax</span>
        <span>Stages {new Date().getFullYear()}/{new Date().getFullYear() + 1}</span>
      </footer>
    </div>
  );
}
