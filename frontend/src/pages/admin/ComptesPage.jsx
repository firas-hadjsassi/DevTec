import { useEffect, useState } from "react";
import {
  getComptes,
  createCompte,
  modifierCompte,
  deleteCompte,
} from "../../api/compteApi";
import { getErrorMessage, getFieldErrors } from "../../api/axiosClient";
import { useAuth } from "../../context/AuthContext";
import ErrorMessage from "../../components/ErrorMessage";
import ConfirmButton from "../../components/ConfirmButton";
import PageHeader from "../../components/PageHeader";
import { libelleRole } from "../../utils/format";
import Icone from "../../components/Icone";

const VIDE = { login: "", mdp: "", role: "RH", nom: "", specialite: "" };
const ROLES = ["RH", "MENTOR"];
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

/** Cas « gérer comptes » : création des comptes et attribution des rôles. */
export default function ComptesPage() {
  const { user } = useAuth();

  const [comptes, setComptes] = useState([]);
  const [form, setForm] = useState(VIDE);
  const [filtreRole, setFiltreRole] = useState("");
  const [version, setVersion] = useState(0);

  const [erreur, setErreur] = useState("");
  const [erreursChamps, setErreursChamps] = useState({});
  const [message, setMessage] = useState("");
  const [consultation, setConsultation] = useState(null);
  const [edition, setEdition] = useState(null);
  const [editionLogin, setEditionLogin] = useState("");
  const [editionNom, setEditionNom] = useState("");
  const [editionMdp, setEditionMdp] = useState("");

  useEffect(() => {
    getComptes()
      .then(setComptes)
      .catch((err) => setErreur(getErrorMessage(err)));
  }, [version]);

  useEffect(() => {
    if (!edition && !consultation) return undefined;
    const fermerAvecEscape = (event) => {
      if (event.key === "Escape") {
        setConsultation(null);
        setEdition(null);
        setEditionLogin("");
        setEditionNom("");
        setEditionMdp("");
      }
    };
    document.addEventListener("keydown", fermerAvecEscape);
    return () => document.removeEventListener("keydown", fermerAvecEscape);
  }, [edition, consultation]);

  const resetMessages = () => {
    setErreur("");
    setErreursChamps({});
    setMessage("");
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    resetMessages();
    try {
      const compte = await createCompte({
        login: form.login.trim(),
        mdp: form.mdp,
        role: form.role,
        nom: form.role === "ADMIN" ? null : form.nom.trim(),
        specialite: form.role === "MENTOR" ? form.specialite.trim() : null,
      });
      setMessage(`Compte « ${compte.login} » créé (${libelleRole(compte.role)}).`);
      setForm(VIDE);
      setVersion((v) => v + 1);
    } catch (err) {
      setErreur(getErrorMessage(err));
      setErreursChamps(getFieldErrors(err));
    }
  };

  const commencerEdition = (compte) => {
    resetMessages();
    setEdition(compte);
    setEditionLogin(compte.login);
    setEditionNom(compte.nom || "");
    setEditionMdp("");
  };

  const annulerEdition = () => {
    setEdition(null);
    setEditionLogin("");
    setEditionNom("");
    setEditionMdp("");
  };

  const enregistrerEdition = async (e) => {
    e.preventDefault();
    resetMessages();
    try {
      const compte = await modifierCompte(edition.id, {
        login: editionLogin.trim(),
        nom: edition.role === "ADMIN" ? null : editionNom.trim(),
        mdp: editionMdp || null,
      });
      setMessage(`Compte « ${compte.login} » modifié.`);
      annulerEdition();
      setVersion((v) => v + 1);
    } catch (err) {
      setErreur(getErrorMessage(err));
      setErreursChamps(getFieldErrors(err));
    }
  };

  const supprimer = async (compte) => {
    resetMessages();
    try {
      await deleteCompte(compte.id);
      setMessage(`Compte « ${compte.login} » supprimé.`);
      setVersion((v) => v + 1);
    } catch (err) {
      setErreur(getErrorMessage(err));
    }
  };

  const comptesFiltres = filtreRole ? comptes.filter((c) => c.role === filtreRole) : comptes;

  return (
    <>
      <PageHeader
        fil="Administration"
        titre="Comptes utilisateurs"
      />

      <ErrorMessage message={erreur} erreurs={erreursChamps} />
      {message && <div className="avis avis--succes">{message}</div>}

      <section className="bloc">
        <h2 className="bloc__titre">Créer un compte</h2>
        <form className="formulaire" onSubmit={handleSubmit}>
          <div className="grille-2">
            <div className="champ">
              <label htmlFor="login">Login</label>
              <input id="login" name="login" value={form.login} onChange={handleChange} required maxLength={50} />
            </div>
            <div className="champ">
              <label htmlFor="mdp">Mot de passe</label>
              <input
                id="mdp"
                name="mdp"
                type="password"
                value={form.mdp}
                onChange={handleChange}
                required
                minLength={4}
              />
            </div>
            <div className="champ">
              <label htmlFor="role">Rôle</label>
              <select id="role" name="role" value={form.role} onChange={handleChange}>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {libelleRole(r)}
                  </option>
                ))}
              </select>
            </div>
            {form.role !== "ADMIN" && (
              <div className="champ">
                <label htmlFor="nom">{form.role === "RH" ? "Nom de l'agent RH" : "Nom du mentor"}</label>
                <input id="nom" name="nom" value={form.nom} onChange={handleChange} required maxLength={100} />
              </div>
            )}
            {form.role === "MENTOR" && (
              <div className="champ">
                <label htmlFor="specialite">Spécialité</label>
                <input
                  id="specialite"
                  name="specialite"
                  value={form.specialite}
                  onChange={handleChange}
                  maxLength={100}
                />
              </div>
            )}
          </div>
          <div className="actions">
            <button className="btn btn--plein" type="submit">
              Créer le compte
            </button>
          </div>
        </form>
      </section>

      <div className="barre-outils">
        <h2>
          Comptes existants <span className="discret mono">({comptesFiltres.length})</span>
        </h2>
        <select
          className="recherche"
          value={filtreRole}
          onChange={(e) => setFiltreRole(e.target.value)}
          aria-label="Filtrer par rôle"
        >
          <option value="">Tous les rôles</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {libelleRole(r)}
            </option>
          ))}
        </select>
      </div>

      <div className="tableau-conteneur">
        <table className="tableau">
          <thead>
            <tr>
              <th>Login</th>
              <th>Nom</th>
              <th>Rôle</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {comptesFiltres.map((c) => {
              const estMoi = c.login === user.login;
              return (
                <tr key={c.id}>
                  <td>
                    <span className="code">{c.login}</span> {estMoi && <span className="discret">(vous)</span>}
                  </td>
                  <td>{c.nom || "—"}</td>
                  <td>{libelleRole(c.role)}</td>
                  <td>
                    <div className="actions">
                      <button
                        type="button"
                        className="btn btn--icone"
                        onClick={() => setConsultation(c)}
                        title="Voir le compte"
                        aria-label="Voir le compte"
                      >
                        <Icone nom="voir" />
                      </button>
                      <button
                        type="button"
                        className="btn btn--icone"
                        onClick={() => commencerEdition(c)}
                        title="Modifier le compte"
                        aria-label="Modifier le compte"
                      >
                        <Icone nom="modifier" />
                      </button>
                      <ConfirmButton
                        titre={estMoi ? "Impossible de supprimer votre propre compte" : "Supprimer le compte"}
                        message={`Supprimer le compte « ${c.login} » ?`}
                        onConfirm={() => supprimer(c)}
                        disabled={estMoi}
                      >
                        <Icone nom="supprimer" />
                      </ConfirmButton>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {consultation && (() => {
        const meta = ROLE_META[consultation.role] ?? ROLE_META.ADMIN;
        const titre = consultation.role === "ADMIN" ? "Administrateur" : consultation.nom || consultation.login;
        return (
          <div
            className="modal-compte"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titre-consultation-compte"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setConsultation(null);
            }}
          >
            <section className="modal-compte__fenetre modal-compte__fenetre--profil modal-compte__fenetre--details">
              <button
                type="button"
                className="btn btn--icone modal-compte__fermer"
                onClick={() => setConsultation(null)}
                title="Fermer"
                aria-label="Fermer"
              >
                <Icone nom="fermer" />
              </button>

              <div className="modal-compte__entete">
                <span className={`profil__avatar ${meta.classe}`} aria-hidden="true">
                  {(titre || "?").charAt(0).toUpperCase()}
                </span>
                <div className="profil__entete-ligne">
                  <h2 id="titre-consultation-compte" className="profil__nom">
                    {titre}
                  </h2>
                  {consultation.role !== "ADMIN" && (
                    <span className="profil__badge">{libelleRole(consultation.role)}</span>
                  )}
                </div>
                <p className="profil__desc">{meta.description}</p>
              </div>

              <div className="modal-compte__section">
                <h3 className="modal-compte__section-titre">
                  <Icone nom="profil" />
                  Informations personnelles
                </h3>
                <div className="compte-details">
                  <div className="compte-details__ligne">
                    <span className="compte-details__label">Login</span>
                    <span className="compte-details__valeur">
                      <span className="code">{consultation.login}</span>
                      {consultation.login === user.login && <span className="discret"> (vous)</span>}
                    </span>
                  </div>
                  {consultation.role !== "ADMIN" && (
                    <div className="compte-details__ligne">
                      <span className="compte-details__label">Nom</span>
                      <span className="compte-details__valeur">{consultation.nom || "—"}</span>
                    </div>
                  )}
                  <div className="compte-details__ligne">
                    <span className="compte-details__label">Rôle</span>
                    <span className="compte-details__valeur">{libelleRole(consultation.role)}</span>
                  </div>
                </div>
              </div>
            </section>
          </div>
        );
      })()}

      {edition && (() => {
        const meta = ROLE_META[edition.role] ?? ROLE_META.ADMIN;
        const titre = edition.role === "ADMIN" ? "Administrateur" : editionNom || edition.nom || edition.login;
        return (
          <div
            className="modal-compte"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titre-edition-compte"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) annulerEdition();
            }}
          >
            <section className="modal-compte__fenetre modal-compte__fenetre--profil">
              <button
                type="button"
                className="btn btn--icone modal-compte__fermer"
                onClick={annulerEdition}
                title="Fermer"
                aria-label="Fermer"
              >
                <Icone nom="fermer" />
              </button>

              <div className="modal-compte__entete">
                <span className={`profil__avatar ${meta.classe}`} aria-hidden="true">
                  {(titre || "?").charAt(0).toUpperCase()}
                </span>
                <div className="profil__entete-ligne">
                  <h2 id="titre-edition-compte" className="profil__nom">
                    {titre}
                  </h2>
                  {edition.role !== "ADMIN" && (
                    <span className="profil__badge">{libelleRole(edition.role)}</span>
                  )}
                </div>
                <p className="profil__desc">{meta.description}</p>
              </div>

              <ErrorMessage message={erreur} erreurs={erreursChamps} />

              <form className="formulaire" onSubmit={enregistrerEdition}>
                <div className="modal-compte__section">
                  <h3 className="modal-compte__section-titre">
                    <Icone nom="profil" />
                    Informations personnelles
                  </h3>
                  <div className="grille-2">
                    <div className="champ">
                      <label htmlFor="editionLogin">Identifiant de connexion (login)</label>
                      <input
                        id="editionLogin"
                        value={editionLogin}
                        onChange={(e) => setEditionLogin(e.target.value)}
                        required
                        maxLength={50}
                        autoFocus
                      />
                    </div>
                    {edition.role !== "ADMIN" && (
                      <div className="champ">
                        <label htmlFor="editionNom">Nom</label>
                        <input
                          id="editionNom"
                          value={editionNom}
                          onChange={(e) => setEditionNom(e.target.value)}
                          required
                          maxLength={100}
                        />
                      </div>
                    )}
                    <div className="champ">
                      <label htmlFor="editionRole">Rôle</label>
                      <input id="editionRole" value={libelleRole(edition.role)} disabled />
                    </div>
                  </div>
                </div>

                <div className="modal-compte__section">
                  <h3 className="modal-compte__section-titre">
                    <Icone nom="cle" />
                    Sécurité et mot de passe
                  </h3>
                  <p className="champ__aide">
                    Laissez ce champ vide pour conserver le mot de passe actuel.
                  </p>
                  <div className="champ">
                    <label htmlFor="editionMdp">Nouveau mot de passe</label>
                    <input
                      id="editionMdp"
                      type="password"
                      value={editionMdp}
                      onChange={(e) => setEditionMdp(e.target.value)}
                      minLength={4}
                      autoComplete="new-password"
                    />
                  </div>
                </div>

                <div className="actions profil__actions">
                  <button type="submit" className="btn btn--plein">Enregistrer les modifications</button>
                  <button type="button" className="btn" onClick={annulerEdition}>Annuler</button>
                </div>
              </form>
            </section>
          </div>
        );
      })()}
    </>
  );
}
