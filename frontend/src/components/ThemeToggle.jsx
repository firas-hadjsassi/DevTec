import { useEffect, useState } from "react";

/** Thème appliqué au chargement par le script de index.html ("clair" ou "sombre"). */
function themeActuel() {
  return document.documentElement.dataset.theme === "sombre" ? "sombre" : "clair";
}

/** Bouton de bascule entre le mode clair et le mode sombre (choix mémorisé dans le navigateur). */
export default function ThemeToggle() {
  const [theme, setTheme] = useState(themeActuel);
  const sombre = theme === "sombre";

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("theme", theme);
    } catch {
      // stockage indisponible : le thème reste valable pour la session
    }
  }, [theme]);

  const libelle = sombre ? "Passer en mode clair" : "Passer en mode sombre";

  return (
    <button
      type="button"
      className="theme"
      onClick={() => setTheme(sombre ? "clair" : "sombre")}
      aria-label={libelle}
      title={libelle}
    >
      {sombre ? (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        </svg>
      )}
    </button>
  );
}
