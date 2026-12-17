import { useEffect, useState } from "react";
import { getProfil, updateProfil } from "../api/authApi";
import { getErrorMessage, getFieldErrors } from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import ErrorMessage from "../components/ErrorMessage";
import PageHeader from "../components/PageHeader";
import Icone from "../components/Icone";
import { libelleRole } from "../utils/format";

const ROLE_META = {
  RH: {
    classe: "profil__avatar--rh",
    description: "Validation des projets, suivi des candidatures, des stagiaires et des conventions.",
  },
  MENTOR: {
    classe: "profil__avatar--mentor",
    description: "Proposition et encadrement des projets de stage, suivi des stagiaires retenus.",
  },
  ADMIN: {
    classe: "profil__avatar--admin",
    description: "Administration des comptes utilisateurs et attribution des rôles.",
  },
};

/** Modification du profil connecté (Admin, Service RH ou Mentor). */
export default function ProfilPage() {
  const { user, updateSession } = useAuth();

  const [initial, setInitial] = useState(null);
  const [form, setForm] = useState({
    login: "",
    nom: "",
    specialite: "",
    motDePasseActuel: "",
    nouveauMotDePasse: "",
    confirmationMotDePasse: "",
  });
  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [erreursChamps, setErreursChamps] = useState({});
  const [message, setMessage] = useState("");

  useEffect(() => {
    getProfil()
      .then((p) => {
        const etat = {
          login: p.login ?? "",
          nom: p.role === "ADMIN" ? "" : p.nom ?? "",
          specialite: p.specialite ?? "",
          motDePasseActuel: "",
          nouveauMotDePasse: "",
          confirmationMotDePasse: "",
        };
        setInitial(etat);
        setForm(etat);
      })
      .catch((err) => setErreur(getErrorMessage(err)))
      .finally(() => setChargement(false));
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const reinitialiser = () => {
    if (!initial) return;
    setForm(initial);
    setErreur("");
    setErreursChamps({});
    setMessage("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErreur("");
    setErreursChamps({});
    setMessage("");

    if (form.nouveauMotDePasse && form.nouveauMotDePasse !== form.confirmationMotDePasse) {
      setErreur("La confirmation du nouveau mot de passe ne correspond pas.");
      return;
    }

    if (form.nouveauMotDePasse && !form.motDePasseActuel) {
      setErreur("Veuillez saisir votre mot de passe actuel pour le modifier.");
      return;
    }

    setEnvoi(true);
    try {
      const payload = {
        login: form.login.trim(),
        nom: user.role === "ADMIN" ? null : form.nom.trim(),
        specialite: user.role === "MENTOR" ? form.specialite.trim() : null,
        motDePasseActuel: form.nouveauMotDePasse ? form.motDePasseActuel : null,
        nouveauMotDePasse: form.nouveauMotDePasse || null,
      };
      const maj = await updateProfil(payload);
      updateSession(maj);
      const prochain = {
        login: maj.login ?? "",
        nom: maj.role === "ADMIN" ? "" : maj.nom ?? "",
        specialite: maj.specialite ?? "",
        motDePasseActuel: "",
        nouveauMotDePasse: "",
        confirmationMotDePasse: "",
      };
      setInitial(prochain);
      setForm(prochain);
      setMessage("Votre profil a été mis à jour avec succès.");
    } catch (err) {
      setErreur(getErrorMessage(err));
      setErreursChamps(getFieldErrors(err));
    } finally {
      setEnvoi(false);
    }
  };

  if (chargement) return <p className="discret">Chargement…</p>;

  const meta = ROLE_META[user.role] ?? ROLE_META.ADMIN;
  const nomAffiche = user.role === "ADMIN" ? "Administrateur" : form.nom || user.nom || form.login;
  const initiale = (nomAffiche || "?").charAt(0).toUpperCase();

  return (
    <div className="profil">
      <PageHeader fil={libelleRole(user.role)} titre="Modifier profil" />

      <section className="bloc profil__banniere">
        <span className={`profil__avatar ${meta.classe}`} aria-hidden="true">
          {initiale}
        </span>
        <div className="profil__identite">
          <div className="profil__entete-ligne">
            <h2 className="profil__nom">{nomAffiche}</h2>
            {user.role !== "ADMIN" && (
              <span className="profil__badge">{libelleRole(user.role)}</span>
            )}
          </div>
          {user.role === "MENTOR" && form.specialite && (
            <p className="profil__meta">{form.specialite}</p>
          )}
          <p className="profil__desc">{meta.description}</p>
        </div>
      </section>

      <ErrorMessage message={erreur} erreurs={erreursChamps} />
      {message && <div className="avis avis--succes">{message}</div>}

      <form className="formulaire" onSubmit={handleSubmit}>
        <section className="bloc">
          <h2 className="bloc__titre profil__section-titre">
            <Icone nom="profil" />
            Informations personnelles
          </h2>

          <div className="grille-2">
            {user.role !== "ADMIN" && (
              <div className="champ">
                <label htmlFor="nom">
                  {user.role === "RH" ? "Nom complet" : "Nom du mentor"}
                </label>
                <input
                  id="nom"
                  name="nom"
                  value={form.nom}
                  onChange={handleChange}
                  required
                  maxLength={100}
                />
              </div>
            )}

            <div className="champ">
              <label htmlFor="login">Identifiant de connexion (login)</label>
              <input
                id="login"
                name="login"
                value={form.login}
                onChange={handleChange}
                required
                maxLength={50}
              />
            </div>

            {user.role === "MENTOR" && (
              <div className="champ">
                <label htmlFor="specialite">Spécialité</label>
                <input
                  id="specialite"
                  name="specialite"
                  value={form.specialite}
                  onChange={handleChange}
                  placeholder="Ex. Développement web, Data, DevOps…"
                  maxLength={100}
                />
              </div>
            )}

            {user.role !== "RH" && (
              <div className="champ">
                <label htmlFor="role">Rôle</label>
                <input id="role" value={libelleRole(user.role)} disabled />
              </div>
            )}
          </div>
        </section>

        <section className="bloc">
          <h2 className="bloc__titre profil__section-titre">
            <Icone nom="cle" />
            Sécurité et mot de passe
          </h2>
          <p className="champ__aide">
            Laissez ces champs vides si vous ne souhaitez pas modifier votre mot de passe.
          </p>

          <div className="profil__mdp-grille">
            <div className="champ">
              <label htmlFor="motDePasseActuel">Mot de passe actuel</label>
              <input
                id="motDePasseActuel"
                name="motDePasseActuel"
                type="password"
                value={form.motDePasseActuel}
                onChange={handleChange}
                autoComplete="current-password"
              />
            </div>

            <div className="grille-2">
              <div className="champ">
                <label htmlFor="nouveauMotDePasse">Nouveau mot de passe</label>
                <input
                  id="nouveauMotDePasse"
                  name="nouveauMotDePasse"
                  type="password"
                  value={form.nouveauMotDePasse}
                  onChange={handleChange}
                  minLength={4}
                  autoComplete="new-password"
                />
              </div>

              <div className="champ">
                <label htmlFor="confirmationMotDePasse">Confirmer le nouveau mot de passe</label>
                <input
                  id="confirmationMotDePasse"
                  name="confirmationMotDePasse"
                  type="password"
                  value={form.confirmationMotDePasse}
                  onChange={handleChange}
                  minLength={4}
                  autoComplete="new-password"
                />
              </div>
            </div>
          </div>
        </section>

        <div className="actions profil__actions">
          <button type="submit" className="btn btn--plein" disabled={envoi}>
            {envoi ? "Enregistrement…" : "Enregistrer les modifications"}
          </button>
          <button type="button" className="btn" onClick={reinitialiser} disabled={envoi}>
            Réinitialiser
          </button>
        </div>
      </form>
    </div>
  );
}
