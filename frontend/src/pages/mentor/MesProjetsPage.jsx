import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMesProjets, deleteProjet } from "../../api/projetApi";
import { getErrorMessage } from "../../api/axiosClient";
import ErrorMessage from "../../components/ErrorMessage";
import ConfirmButton from "../../components/ConfirmButton";
import PageHeader from "../../components/PageHeader";
import ProjetDetailModal from "../../components/ProjetDetailModal";
import { formatDate, libelleNiveau, libellePlaces } from "../../utils/format";
import Icone from "../../components/Icone";

/** Cas « gérer projets » : projets encadrés par le mentor connecté. */
export default function MesProjetsPage() {
  const [projets, setProjets] = useState([]);
  const [projetConsulte, setProjetConsulte] = useState(null);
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
          <table className="tableau tableau--projets-mentor">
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
                    {libellePlaces(p)}
                  </td>
                  <td>{p.niveaux.map(libelleNiveau).join(", ")}</td>
                  <td className="num">{p.competences.length}</td>
                  <td className="num">{p.taches.length}</td>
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

      <ProjetDetailModal projet={projetConsulte} onClose={() => setProjetConsulte(null)} />
    </>
  );
}
