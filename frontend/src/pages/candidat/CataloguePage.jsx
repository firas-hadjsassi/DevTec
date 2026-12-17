import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getProjets } from "../../api/projetApi";
import { getErrorMessage } from "../../api/axiosClient";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";
import { formatDate, duree, libelleNiveau, candidaturesOuvertes } from "../../utils/format";

/** Catalogue des stages publié par le service RH (accès public). */
export default function CataloguePage() {
  const [projets, setProjets] = useState([]);
  const [recherche, setRecherche] = useState("");
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    getProjets()
      .then(setProjets)
      .catch((err) => setErreur(getErrorMessage(err)))
      .finally(() => setChargement(false));
  }, []);

  const filtre = recherche.trim().toLowerCase();
  const projetsFiltres = projets.filter(
    (p) =>
      p.titre.toLowerCase().includes(filtre) ||
      p.competences.some((c) => c.libelle.toLowerCase().includes(filtre))
  );

  return (
    <>
      <PageHeader titre="Offres de stage">
        <input
          type="search"
          className="recherche"
          placeholder="Filtrer par titre ou compétence"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          aria-label="Filtrer les offres"
        />
      </PageHeader>

      <ErrorMessage message={erreur} />
      {chargement && <p className="discret">Chargement…</p>}

      {!chargement && !erreur && projetsFiltres.length === 0 && (
        <p className="vide">
          {filtre ? "Aucune offre ne correspond à votre recherche." : "Aucune offre publiée pour le moment."}
        </p>
      )}

      {projetsFiltres.length > 0 && (
        <>
          <p className="compteur">
            {projetsFiltres.length} offre{projetsFiltres.length > 1 ? "s" : ""}
          </p>
          <ol className="offres">
            {projetsFiltres.map((p) => (
              <li key={p.id} className="offre">
                <div className="offre__periode">
                  <span>{formatDate(p.dateDebut)}</span>
                  <span>{formatDate(p.dateFin)}</span>
                  <span className="offre__duree">{duree(p.dateDebut, p.dateFin)}</span>
                </div>

                <div className="offre__corps">
                  <h2>
                    <Link to={`/projets/${p.id}`}>{p.titre}</Link>
                  </h2>
                  <p className="offre__meta">
                    Encadré par {p.mentorNom} <br /> Niveau: {p.niveaux.map(libelleNiveau).join(", ")} <br /> Places
                    disponibles :{" "}
                    {p.placesRestantes > 0
                      ? `${p.placesRestantes} / ${p.nombrePlaces}`
                      : `0 / ${p.nombrePlaces} (Complet)`}
                  </p>
                  <ul className="puces offre__competences">
                    {p.competences.map((c) => (
                      <li key={c.competenceId} className="puce">
                        {c.libelle}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="actions">
                  <Link to={`/projets/${p.id}`} className="btn btn--petit">
                    Fiche
                  </Link>
                  {candidaturesOuvertes(p.dateDebut) ? (
                    <Link to={`/candidater/${p.id}`} className="btn btn--plein btn--petit">
                      Postuler
                    </Link>
                  ) : (
                    <span className="mention">Candidatures closes</span>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}
