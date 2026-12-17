import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getProjet } from "../../api/projetApi";
import { getCompetences, getNiveaux } from "../../api/referenceApi";
import { soumettreCandidature } from "../../api/candidatureApi";
import { getErrorMessage, getFieldErrors } from "../../api/axiosClient";
import ErrorMessage from "../../components/ErrorMessage";
import Icone from "../../components/Icone";
import PageHeader from "../../components/PageHeader";
import { formatDate, duree, libelleNiveau, candidaturesOuvertes } from "../../utils/format";

/** Cas d'utilisation « soumettre candidature ». */
export default function CandidaturePage() {
  const { projetId } = useParams();

  const [projet, setProjet] = useState(null);
  const [niveaux, setNiveaux] = useState([]);
  const [competences, setCompetences] = useState([]);
  const [form, setForm] = useState({
    nomCandidat: "",
    email: "",
    telephone: "",
    cv: null,
    niveauId: "",
    competenceIds: [],
  });

  const [erreur, setErreur] = useState("");
  const [erreursChamps, setErreursChamps] = useState({});
  const [envoi, setEnvoi] = useState(false);
  const [resultat, setResultat] = useState(null);

  useEffect(() => {
    Promise.all([getProjet(projetId), getNiveaux(), getCompetences()])
      .then(([p, n, c]) => {
        setProjet(p);
        setNiveaux(n);
        setCompetences(c);
      })
      .catch((err) => setErreur(getErrorMessage(err)));
  }, [projetId]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (e.target.name === "niveauId") setErreur("");
  };

  const toggleCompetence = (id) => {
    const ids = form.competenceIds.includes(id)
      ? form.competenceIds.filter((x) => x !== id)
      : [...form.competenceIds, id];
    setForm({ ...form, competenceIds: ids });
  };

  const niveauSelectionne = niveaux.find((n) => String(n.id) === String(form.niveauId));
  const niveauxProjet = projet?.niveaux ?? [];
  const niveauNonSouhaite = Boolean(
    niveauSelectionne && niveauxProjet.length > 0 && !niveauxProjet.includes(niveauSelectionne.libelle)
  );
  const libellesNiveauxProjet = niveauxProjet.map(libelleNiveau).join(", ");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (niveauNonSouhaite) {
      setErreur(
        `Ce projet demande uniquement ${niveauxProjet.length === 1 ? "le niveau" : "les niveaux"} : ${libellesNiveauxProjet}. Veuillez choisir un niveau compatible pour envoyer votre candidature.`
      );
      return;
    }

    setErreur("");
    setErreursChamps({});
    setEnvoi(true);
    try {
      const candidature = {
        nomCandidat: form.nomCandidat.trim(),
        email: form.email.trim(),
        telephone: form.telephone.trim(),
        projetId: Number(projetId),
        niveauId: form.niveauId ? Number(form.niveauId) : null,
        competenceIds: form.competenceIds,
      };
      const reponse = await soumettreCandidature(candidature, form.cv);
      setResultat(reponse);
    } catch (err) {
      setErreur(getErrorMessage(err));
      setErreursChamps(getFieldErrors(err));
    } finally {
      setEnvoi(false);
    }
  };

  if (resultat) {
    return (
      <>
        <PageHeader fil="Confirmation de candidature" titre={`Merci, ${form.nomCandidat}`} />

        <section className="resultat-candidature resultat-candidature--acceptee" aria-live="polite">
          <div className="resultat-candidature__entete">
            <span className="resultat-candidature__icone" aria-hidden="true">
              <Icone nom="valider" />
            </span>
            <h2 className="resultat-candidature__titre">Candidature envoyée avec succès !</h2>
            <p className="resultat-candidature__desc">
              Votre candidature pour le projet « {projet.titre} » a bien été enregistrée. Elle sera traitée prochainement
              par notre équipe.
            </p>
          </div>
          <dl className="resultat-candidature__recap">
            <div>
              <dt>Projet</dt>
              <dd>{projet.titre}</dd>
            </div>
            <div>
              <dt>Période</dt>
              <dd>
                <span className="mono">{formatDate(projet.dateDebut)}</span> →{" "}
                <span className="mono">{formatDate(projet.dateFin)}</span>{" "}
                <span className="discret">({duree(projet.dateDebut, projet.dateFin)})</span>
              </dd>
            </div>
            <div>
              <dt>Mentor</dt>
              <dd>{projet.mentorNom}</dd>
            </div>
            <div>
              <dt>Niveau déclaré</dt>
              <dd>{niveauSelectionne ? libelleNiveau(niveauSelectionne.libelle) : "—"}</dd>
            </div>
          </dl>

          <div className="resultat-candidature__email">
            <Icone nom="email" />
            <span>
              Un e-mail de confirmation et de suivi a été envoyé à <strong>{form.email}</strong>.
            </span>
          </div>

          <div className="resultat-candidature__actions">
            <Link to="/" className="btn btn--plein">
              <Icone nom="retour" />
              Retour aux offres de stage
            </Link>
            <Link to={`/projets/${projet.id}`} className="btn">
              Revoir l'offre
            </Link>
          </div>
        </section>
      </>
    );
  }

  if (!projet) {
    return erreur ? <ErrorMessage message={erreur} /> : <p className="discret">Chargement…</p>;
  }

  if (!candidaturesOuvertes(projet.dateDebut)) {
    return (
      <>
        <PageHeader fil={<Link to={`/projets/${projet.id}`}>{projet.titre}</Link>} titre="Candidatures closes" />
        <div className="avis avis--erreur">
          Le délai de réception des candidatures pour ce projet est dépassé (début du stage le{" "}
          {formatDate(projet.dateDebut)}).
        </div>
        <Link to="/" className="btn">
          Voir les autres offres
        </Link>
      </>
    );
  }

  const requises = new Set(projet.competences.map((c) => c.competenceId));

  return (
    <>
      <PageHeader fil={<Link to={`/projets/${projet.id}`}>{projet.titre}</Link>} titre="Formulaire de candidature" />

      <div className="colonnes">
        <form className="formulaire" onSubmit={handleSubmit}>
          <ErrorMessage message={erreur} erreurs={erreursChamps} />

          <section className="bloc">
            <h2 className="bloc__titre">
              <span className="bloc__numero">1</span> Vos coordonnées
            </h2>
            <div className="grille-2">
              <div className="champ">
                <label htmlFor="nomCandidat">Nom et prénom</label>
                <input id="nomCandidat" name="nomCandidat" value={form.nomCandidat} onChange={handleChange} required />
              </div>
              <div className="champ">
                <label htmlFor="email">Adresse e-mail</label>
                <input id="email" name="email" type="email" value={form.email} onChange={handleChange} required />
              </div>
              <div className="champ">
                <label htmlFor="telephone">Numéro de téléphone</label>
                <input
                  id="telephone"
                  name="telephone"
                  type="tel"
                  value={form.telephone}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="champ">
                <label htmlFor="cv">CV</label>
                <input
                  id="cv"
                  name="cv"
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) => setForm({ ...form, cv: e.target.files?.[0] ?? null })}
                  required
                />
              </div>
            </div>
          </section>

          <section className="bloc">
            <h2 className="bloc__titre">
              <span className="bloc__numero">2</span> Niveau d'études
            </h2>
            <div className="champ">
              <label htmlFor="niveauId">Niveau actuel</label>
              <select id="niveauId" name="niveauId" value={form.niveauId} onChange={handleChange} required>
                <option value="">Choisir…</option>
                {niveaux.map((n) => (
                  <option key={n.id} value={n.id}>
                    {libelleNiveau(n.libelle)}
                    {projet.niveaux.includes(n.libelle) ? " (souhaité pour ce projet)" : ""}
                  </option>
                ))}
              </select>
            </div>
            {niveauNonSouhaite && (
              <div className="avis avis--erreur mt" role="alert">
                Ce projet demande uniquement{" "}
                {niveauxProjet.length === 1 ? "le niveau" : "les niveaux"} :{" "}
                <strong>{libellesNiveauxProjet}</strong>. Le niveau sélectionné (
                <strong>{libelleNiveau(niveauSelectionne.libelle)}</strong>) ne correspond pas aux critères souhaités :
                l'envoi de la candidature est bloqué tant que le niveau n'est pas conforme.
              </div>
            )}
          </section>

          <section className="bloc">
            <h2 className="bloc__titre">
              <span className="bloc__numero">3</span> Compétences
            </h2>
            <p className="champ__aide">Cochez les compétences que vous maîtrisez.</p>
            <div className="cases">
              {competences.map((c) => (
                <label key={c.id}>
                  <input
                    type="checkbox"
                    checked={form.competenceIds.includes(c.id)}
                    onChange={() => toggleCompetence(c.id)}
                  />
                  {c.libelle}
                  {requises.has(c.id) && <span className="repere">requise</span>}
                </label>
              ))}
            </div>
            {erreursChamps.competenceIds && <p className="champ__erreur mt">{erreursChamps.competenceIds}</p>}
          </section>

          <div className="actions">
            <button className="btn btn--plein" type="submit" disabled={envoi || niveauNonSouhaite}>
              {envoi ? "Envoi…" : "Envoyer ma candidature"}
            </button>
            <Link to={`/projets/${projet.id}`} className="btn">
              Annuler
            </Link>
          </div>
        </form>

        <aside className="rappel">
          <h2>Rappel de l'offre</h2>
          <dl className="infos infos--compact">
            <dt>Projet</dt>
            <dd>{projet.titre}</dd>
            <dt>Période</dt>
            <dd>
              <span className="mono">{formatDate(projet.dateDebut)}</span> →{" "}
              <span className="mono">{formatDate(projet.dateFin)}</span>
              <br />
              <span className="discret">{duree(projet.dateDebut, projet.dateFin)}</span>
            </dd>
            <dt>Mentor</dt>
            <dd>{projet.mentorNom}</dd>
            <dt>Places disponibles</dt>
            <dd>
              {projet.placesRestantes > 0
                ? `${projet.placesRestantes} / ${projet.nombrePlaces}`
                : `0 / ${projet.nombrePlaces} (Complet)`}
            </dd>
            <dt>Niveaux</dt>
            <dd>{projet.niveaux.map(libelleNiveau).join(", ")}</dd>
          </dl>
        </aside>
      </div>
    </>
  );
}
