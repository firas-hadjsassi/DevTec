import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getCandidatures } from "../../api/candidatureApi";
import { getConventions, genererConvention } from "../../api/conventionApi";
import { getErrorMessage } from "../../api/axiosClient";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";
import { libelleNiveau } from "../../utils/format";

/** Cas « gérer stagiaires » : candidats retenus et établissement de leur convention. */
export default function StagiairesPage() {
  const [stagiaires, setStagiaires] = useState([]);
  const [conventions, setConventions] = useState([]);
  const [version, setVersion] = useState(0);
  const [enCours, setEnCours] = useState(null);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    Promise.all([getCandidatures({ statut: "ACCEPTEE" }), getConventions()])
      .then(([s, c]) => {
        setStagiaires(s);
        setConventions(c);
      })
      .catch((err) => setErreur(getErrorMessage(err)));
  }, [version]);

  const conventionDe = new Map(conventions.map((c) => [c.candidatureId, c]));

  const handleGenerer = async (candidatureId) => {
    setErreur("");
    setMessage("");
    setEnCours(candidatureId);
    try {
      const conv = await genererConvention(candidatureId);
      setMessage(`Convention n° ${conv.numero} établie.`);
      setVersion((v) => v + 1);
    } catch (err) {
      setErreur(getErrorMessage(err));
    } finally {
      setEnCours(null);
    }
  };

  return (
    <>
      <PageHeader
        fil="Service RH"
        titre="Stagiaires"/>

      <ErrorMessage message={erreur} />
      {message && <div className="avis avis--succes">{message}</div>}

      {stagiaires.length === 0 ? (
        <p className="vide">Aucun candidat retenu pour le moment.</p>
      ) : (
        <div className="tableau-conteneur">
          <table className="tableau">
            <thead>
              <tr>
                <th>Stagiaire</th>
                <th>Niveau</th>
                <th>Projet</th>
                <th>Convention</th>
              </tr>
            </thead>
            <tbody>
              {stagiaires.map((s) => {
                const conv = conventionDe.get(s.id);
                return (
                  <tr key={s.id}>
                    <td>
                      <span className="principal">{s.nomCandidat}</span>
                      <span className="secondaire">{s.email}</span>
                    </td>
                    <td>{libelleNiveau(s.niveau)}</td>
                    <td>{s.projetTitre}</td>
                    <td>
                      {conv ? (
                        <Link to={`/rh/conventions/${conv.id}`} className="code">
                          {conv.numero}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          className="btn btn--petit"
                          onClick={() => handleGenerer(s.id)}
                          disabled={enCours === s.id}
                        >
                          {enCours === s.id ? "En cours…" : "Établir la convention"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
