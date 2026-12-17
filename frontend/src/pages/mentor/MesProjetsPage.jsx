import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMesProjets, deleteProjet } from "../../api/projetApi";
import { getErrorMessage } from "../../api/axiosClient";
import ErrorMessage from "../../components/ErrorMessage";
import ConfirmButton from "../../components/ConfirmButton";
import PageHeader from "../../components/PageHeader";
import { formatDate, libelleNiveau } from "../../utils/format";
import Icone from "../../components/Icone";

/** Cas « gérer projets » : projets encadrés par le mentor connecté. */
export default function MesProjetsPage() {
  const [projets, setProjets] = useState([]);
  const [version, setVersion] = useState(0);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    getMesProjets()
      .then(setProjets)
      .catch((err) => setErreur(getErrorMessage(err)));
  }, [version]);

  const supprimer = async (projet) => {
    setErreur("");
    setMessage("");
    try {
      await deleteProjet(projet.id);
      setMessage(`Projet « ${projet.titre} » supprimé.`);
      setVersion((v) => v + 1);
    } catch (err) {
      setErreur(getErrorMessage(err));
    }
  };

  return (
    <>
      <PageHeader fil="Mentor" titre="Mes projets de stage">
        <Link to="/mentor/projets/nouveau" className="btn btn--plein">
          <Icone nom="plus" />
          Nouveau projet
        </Link>
      </PageHeader>

      <ErrorMessage message={erreur} />
      {message && <div className="avis avis--succes">{message}</div>}

      {projets.length === 0 ? (
        <p className="vide">Vous n'avez encore proposé aucun projet.</p>
      ) : (
        <div className="tableau-conteneur">
          <table className="tableau">
            <thead>
              <tr>
                <th>Titre</th>
                <th className="num">Période</th>
                <th className="num">Places</th>
                <th>Niveaux</th>
                <th className="num">Compétences</th>
                <th className="num">Tâches</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {projets.map((p) => (
                <tr key={p.id}>
                  <td className="principal">{p.titre}</td>
                  <td className="num">
                    {p.valide && p.dateDebut && p.dateFin ? (
                      `${formatDate(p.dateDebut)} → ${formatDate(p.dateFin)}`
                    ) : (
                      <span className="statut statut--en_attente">En attente RH</span>
                    )}
                  </td>
                  <td className="num">
                    {p.placesRestantes > 0
                      ? `${p.placesRestantes} / ${p.nombrePlaces}`
                      : `0 / ${p.nombrePlaces} (Complet)`}
                  </td>
                  <td>{p.niveaux.map(libelleNiveau).join(", ")}</td>
                  <td className="num">{p.competences.length}</td>
                  <td className="num">{p.taches.length}</td>
                  <td>
                    <div className="actions">
                      <Link
                        to={`/projets/${p.id}`}
                        className="btn btn--icone"
                        title="Voir la fiche publique"
                        aria-label="Voir la fiche publique"
                      >
                        <Icone nom="voir" />
                      </Link>
                      <Link
                        to={`/mentor/projets/${p.id}`}
                        className="btn btn--icone"
                        title="Modifier le projet"
                        aria-label="Modifier le projet"
                      >
                        <Icone nom="modifier" />
                      </Link>
                      <ConfirmButton
                        titre="Supprimer le projet"
                        message={`Supprimer le projet « ${p.titre} » et ses tâches ?`}
                        onConfirm={() => supprimer(p)}
                      >
                        <Icone nom="supprimer" />
                      </ConfirmButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
