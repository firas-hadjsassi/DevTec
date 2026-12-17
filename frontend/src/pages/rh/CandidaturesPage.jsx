import { useEffect, useState } from "react";
import { getProjets } from "../../api/projetApi";
import {
  getCandidatures,
  getCandidaturesTriees,
  telechargerCvCandidature,
} from "../../api/candidatureApi";
import { getErrorMessage } from "../../api/axiosClient";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";
import Statut from "../../components/Statut";
import Score from "../../components/Score";
import { formatDate, libelleNiveau } from "../../utils/format";

/** Examen des candidatures : tri automatique par score (niveau + compétences pondérées). */
export default function CandidaturesPage() {
  const [projets, setProjets] = useState([]);
  const [projetId, setProjetId] = useState("");
  const [candidatures, setCandidatures] = useState([]);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    getProjets()
      .then(setProjets)
      .catch((err) => setErreur(getErrorMessage(err)));
  }, []);

  useEffect(() => {
    const requete = projetId ? getCandidaturesTriees(projetId) : getCandidatures();
    requete
      .then(setCandidatures)
      .catch((err) => setErreur(getErrorMessage(err)));
  }, [projetId]);

  const telechargerCv = async (candidature) => {
    setErreur("");
    try {
      const fichier = await telechargerCvCandidature(candidature.id);
      const url = URL.createObjectURL(fichier);
      const lien = document.createElement("a");
      lien.href = url;
      lien.download = candidature.cvFilename;
      document.body.appendChild(lien);
      lien.click();
      lien.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setErreur(getErrorMessage(err));
    }
  };

  const projet = projets.find((p) => String(p.id) === projetId);

  return (
    <>
      <PageHeader fil="Service RH" titre="Candidatures">
        <select
          className="recherche"
          value={projetId}
          onChange={(e) => setProjetId(e.target.value)}
          aria-label="Projet"
        >
          <option value="">Tous les projets</option>
          {projets.map((p) => (
            <option key={p.id} value={p.id}>
              {p.titre}
            </option>
          ))}
        </select>
      </PageHeader>

      <ErrorMessage message={erreur} />

      {projet && (
        <dl className="infos infos--compact" style={{ marginBottom: "1.25rem" }}>
          <dt>Niveaux</dt>
          <dd>{projet.niveaux.map(libelleNiveau).join(", ")}</dd>
          <dt>Compétences</dt>
          <dd>{projet.competences.map((c) => `${c.libelle} (×${c.poids})`).join(" · ") || "—"}</dd>
        </dl>
      )}

      {candidatures.length === 0 ? (
        <p className="vide">
          {projetId ? "Aucune candidature pour ce projet." : "Aucune candidature pour le moment."}
        </p>
      ) : (
        <div className="tableau-conteneur">
          <table className="tableau">
            <thead>
              <tr>
                {projetId && <th className="num">Rang</th>}
                {!projetId && <th>Projet</th>}
                <th>Candidat</th>
                <th>Téléphone</th>
                <th>Niveau</th>
                <th>Compétences</th>
                <th className="num">Reçue le</th>
                <th>Score</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {candidatures.map((c, index) => (
                <tr key={c.id}>
                  {projetId && <td className="num">{index + 1}</td>}
                  {!projetId && <td>{c.projetTitre}</td>}
                  <td>
                    <span className="principal">{c.nomCandidat}</span>
                    <span className="secondaire">{c.email}</span>
                    {c.cvFilename && (
                      <button type="button" className="btn btn--petit mt" onClick={() => telechargerCv(c)}>
                        Télécharger le CV
                      </button>
                    )}
                  </td>
                  <td>{c.telephone || "Non renseigné"}</td>
                  <td>{libelleNiveau(c.niveau)}</td>
                  <td>{c.competences.join(", ")}</td>
                  <td className="num">{formatDate(c.dateCandidature)}</td>
                  <td>
                    <Score valeur={c.score} />
                  </td>
                  <td>
                    <Statut valeur={c.statut} />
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
