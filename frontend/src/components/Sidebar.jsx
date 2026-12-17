import { useState, useEffect } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { libelleRole } from "../utils/format";
import ThemeToggle from "./ThemeToggle";
import Icone from "./Icone";

/** Menu de chaque acteur (diagramme de cas d'utilisation). */
const MENUS = {
  RH: {
    titre: "Service RH",
    liens: [
      { to: "/rh", label: "Tableau de bord", end: true },
      { to: "/rh/projets", label: "Projets" },
      { to: "/rh/candidatures", label: "Candidatures" },
      { to: "/rh/stagiaires", label: "Stagiaires" },
      { to: "/rh/conventions", label: "Conventions" },
      { to: "/profil", label: "Modifier profil", icone: "parametres" },
    ],
  },
  MENTOR: {
    titre: "Mentor",
    liens: [
      { to: "/mentor/projets", label: "Mes projets", end: true },
      { to: "/mentor/stagiaires", label: "Stagiaires" },
      { to: "/profil", label: "Modifier profil", icone: "parametres" },
    ],
  },
  ADMIN: {
    titre: "Administration",
    liens: [
      { to: "/admin/comptes", label: "Comptes utilisateurs" },
      { to: "/profil", label: "Modifier profil", icone: "parametres" },
    ],
  },
};

/** Barre latérale de l'espace de travail. */
export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const menu = MENUS[user.role];
  const nom = user.nom ?? user.login;
  const [ouvert, setOuvert] = useState(false);

  // Fermer la sidebar mobile quand on change de page
  useEffect(() => {
    setOuvert(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <>
      {/* Bouton hamburger visible uniquement en mobile */}
      <button
        type="button"
        className="barre__hamburger"
        onClick={() => setOuvert(!ouvert)}
        aria-label={ouvert ? "Fermer le menu" : "Ouvrir le menu"}
        aria-expanded={ouvert}
      >
        <span className={`hamburger__ligne${ouvert ? " hamburger__ligne--ouvert" : ""}`} />
      </button>

      {/* Overlay pour fermer le menu au clic extérieur */}
      {ouvert && <div className="barre__overlay" onClick={() => setOuvert(false)} />}

      <aside className={`barre${ouvert ? " barre--ouvert" : ""}`}>
        <div className="barre__interieur">
          <div className="barre__marque">
            <Link to="/" className="marque">
              <span className="marque__logo">
                DevTec
              </span>
              <span className="marque__produit">Stages</span>
            </Link>
          </div>

          {menu && (
            <nav className="barre__section">
              <p className="barre__titre">{menu.titre}</p>
              {menu.liens.map((lien) => (
                <NavLink key={lien.to} to={lien.to} end={lien.end} className="barre__lien">
                  {lien.icone && <Icone nom={lien.icone} />}
                  <span>{lien.label}</span>
                </NavLink>
              ))}
            </nav>
          )}
          <div className="barre__utilisateur">
            <span className="barre__avatar" aria-hidden="true">
              {nom.charAt(0).toUpperCase()}
            </span>
            <p className="barre__nom">{nom}</p>
            <p className="barre__role">
              {libelleRole(user.role)}
            </p>
            <div className="barre__actions">
              <button type="button" className="btn btn--petit btn--deconnexion" onClick={handleLogout}>
                <Icone nom="deconnexion" />
                Se déconnecter
              </button>
              <ThemeToggle />
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
