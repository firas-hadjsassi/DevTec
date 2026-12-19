import { useEffect } from "react";
import Icone from "./Icone";
import { formatDate, duree, libelleNiveau, libellePlaces } from "../utils/format";
import { parseObjectifs, parseTaches } from "../utils/structureProjet";

/** Modal d'affichage de la fiche détaillée d'un projet de stage. */
export default function ProjetDetailModal({ projet, onClose }) {
  useEffect(() => {
    if (!projet) return undefined;
    const fermerAvecEscape = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", fermerAvecEscape);
    return () => document.removeEventListener("keydown", fermerAvecEscape);
  }, [projet, onClose]);

  if (!projet) return null;

  const competencesTriees = [...(projet.competences ?? [])].sort((a, b) => b.poids - a.poids);
  const objectifs = parseObjectifs(projet.objectifs);
  const taches = parseTaches(projet.taches ?? []);
  const niveaux = projet.niveaux ?? [];

  return (
    <div
      className="modal-compte"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titre-detail-projet"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="modal-compte__fenetre modal-projet">
        <button
          type="button"
          className="btn btn--icone modal-compte__fermer"
          onClick={onClose}
          title="Fermer"
          aria-label="Fermer"
        >
          <Icone nom="fermer" />
        </button>

        <header className="modal-projet__entete">
          <span className={`statut statut--${projet.valide ? "acceptee" : "en_attente"}`}>
            {projet.valide ? "Validé" : "En attente de validation RH"}
          </span>
          <h2 id="titre-detail-projet" className="modal-projet__titre">
            {projet.titre}
          </h2>
        </header>

        <div className="modal-projet__corps">
          <div className="modal-compte__section">
            <dl className="infos">
              <dt>Durée</dt>
              <dd>
                {projet.dateDebut && projet.dateFin ? (
                  <>
                    {duree(projet.dateDebut, projet.dateFin)} — du{" "}
                    <span className="mono">{formatDate(projet.dateDebut)}</span> au{" "}
                    <span className="mono">{formatDate(projet.dateFin)}</span>
                  </>
                ) : (
                  <span className="discret">Dates à définir par le service RH</span>
                )}
              </dd>
              <dt>Mentor</dt>
              <dd>{projet.mentorNom}</dd>
              <dt>Places réservées</dt>
              <dd>{libellePlaces(projet)}</dd>
              <dt>Niveaux souhaités</dt>
              <dd>{niveaux.length > 0 ? niveaux.map(libelleNiveau).join(", ") : "—"}</dd>
            </dl>
          </div>

          <div className="modal-compte__section">
            <h3 className="modal-compte__section-titre">Objectifs du projet</h3>
            {objectifs.length === 0 ? (
              <p className="discret sans-marge">Non renseignés.</p>
            ) : (
              <ol className="liste-hierarchique liste-hierarchique--numerotee">
                {objectifs.map((obj, index) => (
                  <li key={index} className="liste-hierarchique__item">
                    <span className="liste-hierarchique__titre">
                      {obj.titre}
                      {obj.sousObjectifs.length > 0 && !obj.titre.endsWith(":") ? " :" : ""}
                    </span>
                    {obj.sousObjectifs.length > 0 && (
                      <ul className="liste-hierarchique__sous">
                        {obj.sousObjectifs.map((sous, sousIndex) => (
                          <li key={sousIndex}>{sous}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="modal-compte__section">
            <h3 className="modal-compte__section-titre">Compétences requises</h3>
            {competencesTriees.length === 0 ? (
              <p className="discret sans-marge">Aucune compétence particulière.</p>
            ) : (
              <table className="tableau tableau--compact">
                <thead>
                  <tr>
                    <th>Compétence</th>
                    <th className="num">Poids</th>
                  </tr>
                </thead>
                <tbody>
                  {competencesTriees.map((c) => (
                    <tr key={c.competenceId}>
                      <td>{c.libelle}</td>
                      <td className="num">{c.poids}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="modal-compte__section">
            <h3 className="modal-compte__section-titre">Tâches du projet</h3>
            {taches.length === 0 ? (
              <p className="discret sans-marge">Aucune tâche définie.</p>
            ) : (
              <ul className="liste-hierarchique liste-hierarchique--puces">
                {taches.map((t, index) => (
                  <li key={index} className="liste-hierarchique__item">
                    <span className="liste-hierarchique__titre">
                      {t.titre}
                      {t.sousTaches.length > 0 && !t.titre.endsWith(":") ? " :" : ""}
                    </span>
                    {t.sousTaches.length > 0 && (
                      <ul className="liste-hierarchique__sous">
                        {t.sousTaches.map((sous, sousIndex) => (
                          <li key={sousIndex}>{sous}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <footer className="modal-projet__pied">
          <button type="button" className="btn" onClick={onClose}>
            Fermer
          </button>
        </footer>
      </section>
    </div>
  );
}
