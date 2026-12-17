import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import ThemeToggle from "./ThemeToggle";

/** Bandeau du site public (candidats). */
export default function Navbar() {
  const [menuOuvert, setMenuOuvert] = useState(false);

  return (
    <header className="site__entete">
      <Link to="/" className="marque">
        <span className="marque__logo">
          DevTec
        </span>
        <span className="marque__produit">Stages</span>
      </Link>

      <button
        type="button"
        className="hamburger"
        onClick={() => setMenuOuvert(!menuOuvert)}
        aria-label={menuOuvert ? "Fermer le menu" : "Ouvrir le menu"}
        aria-expanded={menuOuvert}
      >
        <span className={`hamburger__ligne${menuOuvert ? " hamburger__ligne--ouvert" : ""}`} />
      </button>

      <div className={`site__droite${menuOuvert ? " site__droite--ouvert" : ""}`}>
        <nav className="site__nav">
          <NavLink to="/" end onClick={() => setMenuOuvert(false)}>
            Offres de stage
          </NavLink>
          <NavLink to="/login" onClick={() => setMenuOuvert(false)}>Connexion</NavLink>
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
