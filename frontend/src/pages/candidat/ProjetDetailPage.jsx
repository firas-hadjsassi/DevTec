import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getProjet } from "../../api/projetApi";
import { getErrorMessage } from "../../api/axiosClient";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";
import { formatDate, duree, libelleNiveau, candidaturesOuvertes } from "../../utils/format";
import { parseObjectifs, parseTaches } from "../../utils/structureProjet";

/** Fiche de description de projet (Annexe 1). */
export default function ProjetDetailPage() {
  const { id } = useParams();
  const [projet, setProjet] = useState(null);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    getProjet(id)
      .then(setProjet)
      .catch((err) => setErreur(getErrorMessage(err)));
  }, [id]);

  if (erreur) return <ErrorMessage message={erreur} />;
  if (!projet) return <p className="discret">Chargement…</p>;

  const competencesTriees = [...projet.competences].sort((a, b) => b.poids - a.poids);
  const objectifs = parseObjectifs(projet.objectifs);
  const taches = parseTaches(projet.taches);

  return (
    <>
      <PageHeader fil={<Link to="/">Offres de stage</Link>} titre={projet.titre}>
        {!projet.valide ? (
          <span className="statut statut--en_attente">En attente de validation RH</span>
        ) : candidaturesOuvertes(projet.dateDebut) ? (
          <Link to={`/candidater/${projet.id}`} className="btn btn--plein">
            Postuler à ce stage
          </Link>
        ) : (
          <span className="mention">Candidatures closes</span>
        )}
      </PageHeader>

      <section className="bloc">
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
          <dt>Places disponibles</dt>
          <dd>
            {projet.placesRestantes > 0
              ? `${projet.placesRestantes} / ${projet.nombrePlaces}`
              : `0 / ${projet.nombrePlaces} (Complet)`}
          </dd>
          <dt>Niveaux souhaités</dt>
          <dd>{projet.niveaux.map(libelleNiveau).join(", ")}</dd>
        </dl>
      </section>

      <section className="bloc">
        <h2 className="bloc__titre">Objectifs du projet</h2>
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
      </section>

      <section className="bloc">
        <h2 className="bloc__titre">Compétences requises</h2>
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
      </section>

      <section className="bloc">
        <h2 className="bloc__titre">Tâches du projet</h2>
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
      </section>
    </>
  );
}
