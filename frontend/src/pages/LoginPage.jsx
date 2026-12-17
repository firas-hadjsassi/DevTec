import { useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth, HOME_BY_ROLE } from "../context/AuthContext";
import { getErrorMessage } from "../api/axiosClient";
import ErrorMessage from "../components/ErrorMessage";
import Icone from "../components/Icone";

/** Cas « s'authentifier » (service RH, mentor, administrateur). */
export default function LoginPage() {
  const { user, login } = useAuth();
  const location = useLocation();

  const [form, setForm] = useState({ login: "", mdp: "" });
  const [voirMdp, setVoirMdp] = useState(false);
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);

  // Connecté : on part vers la page demandée ou vers l'espace du rôle
  if (user) {
    const destination = location.state?.from ?? HOME_BY_ROLE[user.role] ?? "/";
    return <Navigate to={destination} replace />;
  }

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErreur("");
    setChargement(true);
    try {
      await login(form.login.trim(), form.mdp);
    } catch (err) {
      const status = err.response?.status;
      setErreur(status === 401 || status === 403 ? "Login ou mot de passe incorrect." : getErrorMessage(err));
    } finally {
      setChargement(false);
    }
  };

  return (
     <div className="connexion">
      <center><h1 className="center">Connexion</h1></center>
      <p className="connexion__intro">
        Accès réservé au service RH, aux mentors et à l'administrateur. Les candidats n'ont pas besoin de compte pour
        postuler.
      </p>
      <ErrorMessage message={erreur} />

      <form className="formulaire" onSubmit={handleSubmit}>
        <div className="champ">
          <label htmlFor="login">Login</label>
          <div className="champ__icone-wrap">
            <span className="champ__icone" aria-hidden="true">
              <Icone nom="profil" />
            </span>
            <input
              id="login"
              name="login"
              value={form.login}
              onChange={handleChange}
              autoComplete="username"
              required
              autoFocus
            />
          </div>
        </div>

        <div className="champ">
          <label htmlFor="mdp">Mot de passe</label>
          <div className="champ__icone-wrap champ__icone-wrap--action">
            <span className="champ__icone" aria-hidden="true">
              <Icone nom="cadenas" />
            </span>
            <input
              id="mdp"
              name="mdp"
              type={voirMdp ? "text" : "password"}
              value={form.mdp}
              onChange={handleChange}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="champ__action"
              onClick={() => setVoirMdp((v) => !v)}
              aria-label={voirMdp ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              title={voirMdp ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            >
              <Icone nom={voirMdp ? "masquer" : "voir"} />
            </button>
          </div>
        </div>

        <button className="btn btn--plein" type="submit" disabled={chargement}>
          <Icone nom="connexion" />
          {chargement ? "Connexion…" : "Se connecter"}
        </button>
      </form>
    </div>
  );
}
