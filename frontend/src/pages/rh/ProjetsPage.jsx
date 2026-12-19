import { useEffect, useState } from "react";
import { getTousProjets, validerProjet, annulerProjet } from "../../api/projetApi";
import { getErrorMessage, getFieldErrors } from "../../api/axiosClient";
import ErrorMessage from "../../components/ErrorMessage";
import ConfirmButton from "../../components/ConfirmButton";
import PageHeader from "../../components/PageHeader";
import ProjetDetailModal from "../../components/ProjetDetailModal";
import Icone from "../../components/Icone";
import { formatDate, libelleNiveau, libellePlaces } from "../../utils/format";

/** Validation des projets proposés par les mentors (Service RH). */
export default function ProjetsPage() {
  const [projets, setProjets] = useState([]);
  const [filtre, setFiltre] = useState("TOUS");
  const [version, setVersion] = useState(0);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");

  const [projetConsulte, setProjetConsulte] = useState(null);
  const [selection, setSelection] = useState(null);
  const [dateDebut, setDateDebut] = useState("");
  const [dateFin, setDateFin] = useState("");
  const [erreurModal, setErreurModal] = useState("");
  const [erreursChamps, setErreursChamps] = useState({});
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    getTousProjets()
      .then(setProjets)
      .catch((err) => setErreur(getErrorMessage(err)));
  }, [version]);

  useEffect(() => {
    if (!selection) return undefined;
    const fermerAvecEscape = (event) => {
      if (event.key === "Escape") fermerModal();
    };
    document.addEventListener("keydown", fermerAvecEscape);
    return () => document.removeEventListener("keydown", fermerAvecEscape);
  }, [selection]);

  const ouvrirValidation = (projet) => {
    setErreur("");
    setMessage("");
    setErreurModal("");
    setErreursChamps({});
    setSelection(projet);
    setDateDebut(projet.dateDebut || "");
    setDateFin(projet.dateFin || "");
  };

  const fermerModal = () => {
    setSelection(null);
    setDateDebut("");
    setDateFin("");
    setErreurModal("");
    setErreursChamps({});
  };

  const confirmerValidation = async (e) => {
    e.preventDefault();
    setErreurModal("");
    setErreursChamps({});

    if (dateFin <= dateDebut) {
      setErreurModal("La date de fin doit être postérieure à la date de début.");
      return;
    }

    setEnvoi(true);
    try {
      const maj = await validerProjet(selection.id, { dateDebut, dateFin });
      setMessage(
        `Le projet « ${maj.titre} » est validé (${formatDate(maj.dateDebut)} → ${formatDate(maj.dateFin)}) et publié sur la page d'accueil.`
      );
      fermerModal();
      setVersion((v) => v + 1);
    } catch (err) {
      setErreurModal(getErrorMessage(err));
      setErreursChamps(getFieldErrors(err));
    } finally {
      setEnvoi(false);
    }
  };

  const annuler = async (projet) => {
    setErreur("");
    setMessage("");
    try {
      await annulerProjet(projet.id);
      setMessage(`Le projet « ${projet.titre} » a été annulé et retiré.`);
      setVersion((v) => v + 1);
    } catch (err) {
      setErreur(getErrorMessage(err));
    }
  };

  const projetsFiltres = projets.filter((p) => {
    if (filtre === "EN_ATTENTE") return !p.valide;
    if (filtre === "VALIDES") return p.valide;
    return true;
  });

  const nbEnAttente = projets.filter((p) => !p.valide).length;

  return (
    <>
      <PageHeader fil="Service RH" titre="Projets de stage">
        <select
          className="recherche"
          value={filtre}
          onChange={(e) => setFiltre(e.target.value)}
          aria-label="Filtrer par statut de validation"
        >
          <option value="TOUS">Tous les projets ({projets.length})</option>
          <option value="EN_ATTENTE">En attente ({nbEnAttente})</option>
          <option value="VALIDES">Validés ({projets.length - nbEnAttente})</option>
        </select>
      </PageHeader>

      <ErrorMessage message={erreur} />
      {message && <div className="avis avis--succes">{message}</div>}

      {projetsFiltres.length === 0 ? (
        <p className="vide">Aucun projet dans cette catégorie.</p>
      ) : (
        <div className="tableau-conteneur">
          <table className="tableau">
            <thead>
              <tr>
                <th>Projet</th>
                <th>Mentor</th>
                <th>Niveaux</th>
                <th className="num">Places</th>
                <th className="num">Période</th>
                <th>Statut</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {projetsFiltres.map((p) => (
                <tr key={p.id}>
                  <td className="principal">{p.titre}</td>
                  <td>{p.mentorNom}</td>
                  <td>{p.niveaux.map(libelleNiveau).join(", ")}</td>
                  <td className="num">
                    {libellePlaces(p)}
                  </td>
                  <td className="num">
                    {p.dateDebut && p.dateFin ? (
                      `${formatDate(p.dateDebut)} → ${formatDate(p.dateFin)}`
                    ) : (
                      <span className="discret">Non définie</span>
                    )}
                  </td>
                  <td>
                    <span className={`statut statut--${p.valide ? "acceptee" : "en_attente"}`}>
                      {p.valide ? "Validé" : "En attente"}
                    </span>
                  </td>
                  <td>
                    <div className="actions">
                      <button
                        type="button"
                        className="btn btn--icone"
                        onClick={() => setProjetConsulte(p)}
                        title="Voir la fiche projet"
                        aria-label="Voir la fiche projet"
                      >
                        <Icone nom="voir" />
                      </button>
                      <button
                        type="button"
                        className={`btn btn--petit${p.valide ? "" : " btn--plein"}`}
                        onClick={() => ouvrirValidation(p)}
                      >
                        <Icone nom="valider" />
                        {p.valide ? "Dates" : "Valider"}
                      </button>
                      {!p.valide && (
                        <ConfirmButton
                          titre="Annuler le projet"
                          message={`Annuler et supprimer le projet « ${p.titre} » proposé par ${p.mentorNom} ?`}
                          onConfirm={() => annuler(p)}
                          className="btn btn--danger btn--petit"
                        >
                          <Icone nom="fermer" />
                          Annuler
                        </ConfirmButton>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selection && (
        <div
          className="modal-compte"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titre-validation-projet"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) fermerModal();
          }}
        >
          <section className="modal-compte__fenetre">
            <h2 id="titre-validation-projet" className="bloc__titre">
              {selection.valide ? "Modifier les dates du projet" : "Valider le projet"} « {selection.titre} »
            </h2>
            <p className="discret" style={{ marginTop: "-0.5rem", marginBottom: "1rem" }}>
              Encadré par {selection.mentorNom} · {selection.nombrePlaces} place
              {selection.nombrePlaces > 1 ? "s" : ""}
            </p>

            <ErrorMessage message={erreurModal} erreurs={erreursChamps} />

            <form className="formulaire" onSubmit={confirmerValidation}>
              <div className="grille-2">
                <div className="champ">
                  <label htmlFor="valDateDebut">Date de début</label>
                  <input
                    id="valDateDebut"
                    type="date"
                    value={dateDebut}
                    onChange={(e) => setDateDebut(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
                <div className="champ">
                  <label htmlFor="valDateFin">Date de fin</label>
                  <input
                    id="valDateFin"
                    type="date"
                    value={dateFin}
                    onChange={(e) => setDateFin(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="actions">
                <button type="submit" className="btn btn--plein" disabled={envoi}>
                  {envoi ? "Validation…" : selection.valide ? "Enregistrer les dates" : "Valider et publier"}
                </button>
                <button type="button" className="btn" onClick={fermerModal}>
                  Annuler
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      <ProjetDetailModal projet={projetConsulte} onClose={() => setProjetConsulte(null)} />
    </>
  );
}
