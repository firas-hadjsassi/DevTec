import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getConventions } from "../../api/conventionApi";
import { getErrorMessage } from "../../api/axiosClient";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";
import { formatDate } from "../../utils/format";
import Icone from "../../components/Icone";

/** Cas « gérer conventions ». */
export default function ConventionsPage() {
  const [conventions, setConventions] = useState([]);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    getConventions()
      .then(setConventions)
      .catch((err) => setErreur(getErrorMessage(err)));
  }, []);

  return (
    <>
      <PageHeader
        fil="Service RH"
        titre="Conventions de stage">
        <Link to="/rh/stagiaires" className="btn">
          Établir depuis les stagiaires
        </Link>
      </PageHeader>

      <ErrorMessage message={erreur} />

      {conventions.length === 0 ? (
        <p className="vide">Aucune convention établie.</p>
      ) : (
        <div className="tableau-conteneur">
          <table className="tableau">
            <thead>
              <tr>
                <th>N°</th>
                <th>Stagiaire</th>
                <th>Projet</th>
                <th>Mentor</th>
                <th className="num">Période</th>
                <th className="num">Établie le</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {conventions.map((c) => (
                <tr key={c.id}>
                  <td className="code">{c.numero}</td>
                  <td className="principal">{c.stagiaire}</td>
                  <td>{c.projetTitre}</td>
                  <td>{c.mentorNom}</td>
                  <td className="num">
                    {formatDate(c.dateDebut)} → {formatDate(c.dateFin)}
                  </td>
                  <td className="num">{formatDate(c.dateCreation)}</td>
                  <td>
                    <Link
                      to={`/rh/conventions/${c.id}`}
                      className="btn btn--icone"
                      title="Ouvrir la convention"
                      aria-label="Ouvrir la convention"
                    >
                      <Icone nom="voir" />
                    </Link>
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
