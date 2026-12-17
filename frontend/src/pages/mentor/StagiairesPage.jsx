import { useEffect, useState } from "react";
import { getMesStagiaires } from "../../api/candidatureApi";
import { getErrorMessage } from "../../api/axiosClient";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";
import { formatDate, libelleNiveau } from "../../utils/format";

/** Stagiaires retenus sur les projets encadrés par le mentor connecté. */
export default function StagiairesPage() {
  const [stagiaires, setStagiaires] = useState([]);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    getMesStagiaires()
      .then(setStagiaires)
      .catch((err) => setErreur(getErrorMessage(err)));
  }, []);

  return (
    <>
      <PageHeader fil="Mentor" titre="Mes stagiaires" />
      <ErrorMessage message={erreur} />

      {stagiaires.length === 0 ? (
        <p className="vide">Aucun stagiaire retenu pour vos projets pour le moment.</p>
      ) : (
        <div className="tableau-conteneur">
          <table className="tableau">
            <thead>
              <tr>
                <th>Stagiaire</th>
                <th>Projet</th>
                <th>Niveau</th>
                <th>Compétences</th>
                <th className="num">Candidature reçue le</th>
              </tr>
            </thead>
            <tbody>
              {stagiaires.map((stagiaire) => (
                <tr key={stagiaire.id}>
                  <td>
                    <span className="principal">{stagiaire.nomCandidat}</span>
                    <span className="secondaire">{stagiaire.email}</span>
                    {stagiaire.telephone && <span className="secondaire">{stagiaire.telephone}</span>}
                  </td>
                  <td>{stagiaire.projetTitre}</td>
                  <td>{libelleNiveau(stagiaire.niveau)}</td>
                  <td>{stagiaire.competences.join(", ") || "—"}</td>
                  <td className="num">{formatDate(stagiaire.dateCandidature)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
