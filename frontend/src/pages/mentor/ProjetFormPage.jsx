import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getProjet, createProjet, updateProjet } from "../../api/projetApi";
import { getCompetences, creerCompetence, supprimerCompetence, getNiveaux } from "../../api/referenceApi";
import { getErrorMessage, getFieldErrors } from "../../api/axiosClient";
import { useAuth } from "../../context/AuthContext";
import ErrorMessage from "../../components/ErrorMessage";
import ConfirmButton from "../../components/ConfirmButton";
import PageHeader from "../../components/PageHeader";
import { libelleNiveau } from "../../utils/format";
import {
  parseObjectifs,
  serializeObjectifs,
  parseTaches,
  serializeTaches,
} from "../../utils/structureProjet";
import Icone from "../../components/Icone";

const VIDE = {
  titre: "",
  nombrePlaces: "",
  objectifs: [], // [{ titre, sousObjectifs: string[] }]
  niveauIds: [],
  competences: [], // [{ competenceId, poids }]
  taches: [], // [{ titre, incluse, sousTaches: string[] }]
};

/** Fiche de description de projet (Annexe 1) : création / modification. */
export default function ProjetFormPage() {
  const { id } = useParams();
  const modeEdition = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();

  const [niveaux, setNiveaux] = useState([]);
  const [refCompetences, setRefCompetences] = useState([]);
  const [form, setForm] = useState(VIDE);
  const [nouvelObjectif, setNouvelObjectif] = useState("");
  const [sousObjectifSaisie, setSousObjectifSaisie] = useState({});
  const [nouvelleTache, setNouvelleTache] = useState("");
  const [sousTacheSaisie, setSousTacheSaisie] = useState({});
  const [nouvelleCompetence, setNouvelleCompetence] = useState("");

  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [erreursChamps, setErreursChamps] = useState({});

  useEffect(() => {
    Promise.all([getNiveaux(), getCompetences(), id ? getProjet(id) : Promise.resolve(null)])
      .then(([n, c, p]) => {
        setNiveaux(n);
        setRefCompetences(c);
        if (p) {
          setForm({
            titre: p.titre,
            nombrePlaces: p.nombrePlaces,
            objectifs: parseObjectifs(p.objectifs),
            niveauIds: n.filter((x) => p.niveaux.includes(x.libelle)).map((x) => x.id),
            competences: p.competences.map((cp) => ({ competenceId: cp.competenceId, poids: cp.poids })),
            taches: parseTaches(p.taches),
          });
        }
      })
      .catch((err) => setErreur(getErrorMessage(err)))
      .finally(() => setChargement(false));
  }, [id]);

  // ----- Champs simples -----
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // ----- Niveaux souhaités (1..*) -----
  const toggleNiveau = (niveauId) => {
    const ids = form.niveauIds.includes(niveauId)
      ? form.niveauIds.filter((x) => x !== niveauId)
      : [...form.niveauIds, niveauId];
    setForm({ ...form, niveauIds: ids });
  };

  // ----- Compétences + poids (classe d'association CompetenceProjet) -----
  const poidsDe = (competenceId) => form.competences.find((c) => c.competenceId === competenceId)?.poids;

  const toggleCompetence = (competenceId) => {
    const existe = form.competences.some((c) => c.competenceId === competenceId);
    const competences = existe
      ? form.competences.filter((c) => c.competenceId !== competenceId)
      : [...form.competences, { competenceId, poids: 1 }];
    setForm({ ...form, competences });
  };

  const changerPoids = (competenceId, poids) => {
    const competences = form.competences.map((c) =>
      c.competenceId === competenceId ? { ...c, poids: Number(poids) } : c
    );
    setForm({ ...form, competences });
  };

  const ajouterCompetence = async () => {
    const libelle = nouvelleCompetence.trim();
    if (!libelle) return;

    setErreur("");
    try {
      const competence = await creerCompetence(libelle);
      setRefCompetences((competences) =>
        [...competences, competence].sort((a, b) => a.libelle.localeCompare(b.libelle))
      );
      setNouvelleCompetence("");
    } catch (err) {
      setErreur(getErrorMessage(err));
    }
  };

  const retirerCompetence = async (competenceId) => {
    setErreur("");
    try {
      await supprimerCompetence(competenceId);
      setRefCompetences((competences) => competences.filter((c) => c.id !== competenceId));
      setForm((current) => ({
        ...current,
        competences: current.competences.filter((c) => c.competenceId !== competenceId),
      }));
    } catch (err) {
      setErreur(getErrorMessage(err));
    }
  };

  // ----- Objectifs et sous-objectifs -----
  const ajouterObjectif = () => {
    const titre = nouvelObjectif.trim();
    if (!titre) return;
    setForm((current) => ({
      ...current,
      objectifs: [...current.objectifs, { titre, sousObjectifs: [] }],
    }));
    setNouvelObjectif("");
  };

  const retirerObjectif = (index) => {
    setForm((current) => ({
      ...current,
      objectifs: current.objectifs.filter((_, i) => i !== index),
    }));
  };

  const ajouterSousObjectif = (index) => {
    const texte = (sousObjectifSaisie[index] || "").trim();
    if (!texte) return;
    setForm((current) => ({
      ...current,
      objectifs: current.objectifs.map((o, i) =>
        i === index ? { ...o, sousObjectifs: [...o.sousObjectifs, texte] } : o
      ),
    }));
    setSousObjectifSaisie((prev) => ({ ...prev, [index]: "" }));
  };

  const retirerSousObjectif = (objIndex, sousIndex) => {
    setForm((current) => ({
      ...current,
      objectifs: current.objectifs.map((o, i) =>
        i === objIndex ? { ...o, sousObjectifs: o.sousObjectifs.filter((_, j) => j !== sousIndex) } : o
      ),
    }));
  };

  // ----- Tâches et sous-tâches (composition) -----
  const ajouterTache = () => {
    const titre = nouvelleTache.trim();
    if (!titre) return;
    setForm((current) => ({
      ...current,
      taches: [...current.taches, { titre, incluse: true, sousTaches: [] }],
    }));
    setNouvelleTache("");
  };

  const toggleTache = (index) => {
    setForm((current) => ({
      ...current,
      taches: current.taches.map((t, i) => (i === index ? { ...t, incluse: !t.incluse } : t)),
    }));
  };

  const retirerTache = (index) => {
    setForm((current) => ({
      ...current,
      taches: current.taches.filter((_, i) => i !== index),
    }));
  };

  const ajouterSousTache = (index) => {
    const texte = (sousTacheSaisie[index] || "").trim();
    if (!texte) return;
    setForm((current) => ({
      ...current,
      taches: current.taches.map((t, i) =>
        i === index ? { ...t, sousTaches: [...t.sousTaches, texte] } : t
      ),
    }));
    setSousTacheSaisie((prev) => ({ ...prev, [index]: "" }));
  };

  const retirerSousTache = (tacheIndex, sousIndex) => {
    setForm((current) => ({
      ...current,
      taches: current.taches.map((t, i) =>
        i === tacheIndex ? { ...t, sousTaches: t.sousTaches.filter((_, j) => j !== sousIndex) } : t
      ),
    }));
  };

  // ----- Envoi -----
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErreur("");
    setErreursChamps({});

    if (form.niveauIds.length === 0) {
      setErreur("Choisissez au moins un niveau d'études.");
      return;
    }

    setEnvoi(true);
    try {
      const payload = {
        ...form,
        objectifs: serializeObjectifs(form.objectifs),
        taches: serializeTaches(form.taches),
        mentorId: user.profilId,
      };
      if (modeEdition) {
        await updateProjet(id, payload);
      } else {
        await createProjet(payload);
      }
      navigate("/mentor/projets");
    } catch (err) {
      setErreur(getErrorMessage(err));
      setErreursChamps(getFieldErrors(err));
    } finally {
      setEnvoi(false);
    }
  };

  if (chargement) return <p className="discret">Chargement…</p>;

  return (
    <>
      <PageHeader
        fil={<Link to="/mentor/projets">Mes projets</Link>}
        titre={modeEdition ? "Modifier la fiche projet" : "Nouvelle fiche projet"}
      />

      <ErrorMessage message={erreur} erreurs={erreursChamps} />

      <form className="formulaire formulaire--projet" onSubmit={handleSubmit}>
        <section className="bloc">
          <h2 className="bloc__titre">
            <span className="bloc__numero">1</span> Informations générales
          </h2>
          <div className="formulaire">
            <div className="champ">
              <label htmlFor="titre">Nom du projet</label>
              <input id="titre" name="titre" value={form.titre} onChange={handleChange} required maxLength={150} />
            </div>
            <div className="champ">
              <label htmlFor="nombrePlaces">Nombre de places</label>
              <input
                id="nombrePlaces"
                name="nombrePlaces"
                type="number"
                min="1"
                step="1"
                value={form.nombrePlaces}
                onChange={handleChange}
                required
              />
              <small className="discret">
                Les dates de début et de fin seront définies par le service RH lors de la validation du projet.
              </small>
            </div>
            <div className="champ">
              <label htmlFor="nouvelObjectif">Objectifs du projet</label>
              <div className="ligne-saisie">
                <input
                  id="nouvelObjectif"
                  value={nouvelObjectif}
                  onChange={(e) => setNouvelObjectif(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      ajouterObjectif();
                    }
                  }}
                  placeholder="Ex. Créer une application mobile conviviale"
                />
                <button type="button" className="btn" onClick={ajouterObjectif}>
                  <Icone nom="plus" />
                  Ajouter
                </button>
              </div>
              {form.objectifs.length > 0 && (
                <ol className="editeur-arbre editeur-arbre--numerote mt">
                  {form.objectifs.map((obj, index) => (
                    <li key={index} className="editeur-arbre__item">
                      <div className="editeur-arbre__entete">
                        <span className="editeur-arbre__titre">
                          <strong>{index + 1}. {obj.titre}</strong>
                        </span>
                        <button
                          type="button"
                          className="btn btn--danger btn--icone"
                          onClick={() => retirerObjectif(index)}
                          title="Supprimer l'objectif"
                          aria-label="Supprimer l'objectif"
                        >
                          <Icone nom="supprimer" />
                        </button>
                      </div>

                      {obj.sousObjectifs.length > 0 && (
                        <ul className="editeur-arbre__sous">
                          {obj.sousObjectifs.map((sous, sousIndex) => (
                            <li key={sousIndex} className="editeur-arbre__sous-item">
                              <span>{sous}</span>
                              <button
                                type="button"
                                className="btn btn--icone btn--petit"
                                onClick={() => retirerSousObjectif(index, sousIndex)}
                                title="Retirer le sous-objectif"
                                aria-label="Retirer le sous-objectif"
                              >
                                <Icone nom="fermer" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}

                      <div className="ligne-saisie editeur-arbre__ajout-sous">
                        <input
                          value={sousObjectifSaisie[index] || ""}
                          onChange={(e) =>
                            setSousObjectifSaisie((prev) => ({ ...prev, [index]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              ajouterSousObjectif(index);
                            }
                          }}
                          placeholder="Ajouter un sous-objectif…"
                        />
                        <button
                          type="button"
                          className="btn btn--petit"
                          onClick={() => ajouterSousObjectif(index)}
                        >
                          <Icone nom="plus" />
                          Sous-objectif
                        </button>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        </section>

        <section className="bloc">
          <h2 className="bloc__titre">
            <span className="bloc__numero">2</span> Niveaux d'études souhaités
          </h2>
          <div className="cases">
            {niveaux.map((n) => (
              <label key={n.id}>
                <input type="checkbox" checked={form.niveauIds.includes(n.id)} onChange={() => toggleNiveau(n.id)} />
                {libelleNiveau(n.libelle)}
              </label>
            ))}
          </div>
        </section>

        <section className="bloc">
          <h2 className="bloc__titre">
            <span className="bloc__numero">3</span> Compétences requises
          </h2>
          <div className="champ">
            <label htmlFor="nouvelleCompetence">Nouvelle compétence</label>
            <div className="ligne-saisie">
              <input
                id="nouvelleCompetence"
                value={nouvelleCompetence}
                onChange={(e) => setNouvelleCompetence(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    ajouterCompetence();
                  }
                }}
                placeholder="Entrez une nouvelle compétence"
                maxLength={100}
              />
              <button type="button" className="btn" onClick={ajouterCompetence}>
                <Icone nom="plus" />
                Ajouter
              </button>
            </div>
          </div>
          <div
            className="projet-form__tableau"
            role="region"
            aria-label="Liste des compétences requises"
            tabIndex={0}
          >
            <table className="tableau tableau--compact">
              <thead>
                <tr>
                  <th style={{ width: 40 }}></th>
                  <th>Compétence</th>
                  <th className="num" style={{ width: 110 }}>
                    Poids
                  </th>
                  <th style={{ width: 48 }}></th>
                </tr>
              </thead>
              <tbody>
                {refCompetences.map((c) => {
                  const poids = poidsDe(c.id);
                  const cochee = poids !== undefined;
                  return (
                    <tr key={c.id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={cochee}
                          onChange={() => toggleCompetence(c.id)}
                          aria-label={c.libelle}
                        />
                      </td>
                      <td>{c.libelle}</td>
                      <td className="num">
                        {cochee && (
                          <input
                            type="number"
                            min={1}
                            max={5}
                            value={poids}
                            onChange={(e) => changerPoids(c.id, e.target.value)}
                            aria-label={`Poids de ${c.libelle}`}
                          />
                        )}
                      </td>
                      <td>
                        <ConfirmButton
                          titre="Supprimer cette compétence du référentiel"
                          message={`Supprimer « ${c.libelle} » du référentiel ? Cette action est impossible si elle est utilisée dans un projet ou une candidature.`}
                          onConfirm={() => retirerCompetence(c.id)}
                        >
                          <Icone nom="supprimer" />
                        </ConfirmButton>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="bloc">
          <h2 className="bloc__titre">
            <span className="bloc__numero">4</span> Tâches du projet
          </h2>
          <div className="champ">
            <label htmlFor="nouvelleTache">Nouvelle tâche</label>
            <div className="ligne-saisie">
              <input
                id="nouvelleTache"
                value={nouvelleTache}
                onChange={(e) => setNouvelleTache(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    ajouterTache();
                  }
                }}
                placeholder="Entrez une nouvelle tâche"
              />
              <button type="button" className="btn" onClick={ajouterTache}>
                <Icone nom="plus" />
                Ajouter
              </button>
            </div>
          </div>

          {form.taches.length > 0 && (
            <ul className="editeur-arbre mt">
              {form.taches.map((t, i) => (
                <li key={i} className="editeur-arbre__item">
                  <div className="editeur-arbre__entete">
                    <div className="editeur-arbre__titre">
                      <input
                        className="tache-projet__case"
                        type="checkbox"
                        checked={t.incluse}
                        onChange={() => toggleTache(i)}
                        aria-label={`Inclure la tâche « ${t.titre} » dans le projet`}
                      />
                      <strong>{t.titre}</strong>
                    </div>
                    <button
                      type="button"
                      className="btn btn--danger btn--icone"
                      onClick={() => retirerTache(i)}
                      title="Retirer la tâche"
                      aria-label="Retirer la tâche"
                    >
                      <Icone nom="supprimer" />
                    </button>
                  </div>

                  {t.sousTaches.length > 0 && (
                    <ul className="editeur-arbre__sous">
                      {t.sousTaches.map((sous, sousIndex) => (
                        <li key={sousIndex} className="editeur-arbre__sous-item">
                          <span>{sous}</span>
                          <button
                            type="button"
                            className="btn btn--icone btn--petit"
                            onClick={() => retirerSousTache(i, sousIndex)}
                            title="Retirer la sous-tâche"
                            aria-label="Retirer la sous-tâche"
                          >
                            <Icone nom="fermer" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="ligne-saisie editeur-arbre__ajout-sous">
                    <input
                      value={sousTacheSaisie[i] || ""}
                      onChange={(e) =>
                        setSousTacheSaisie((prev) => ({ ...prev, [i]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          ajouterSousTache(i);
                        }
                      }}
                      placeholder="Ajouter une sous-tâche…"
                    />
                    <button
                      type="button"
                      className="btn btn--petit"
                      onClick={() => ajouterSousTache(i)}
                    >
                      <Icone nom="plus" />
                      Sous-tâche
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="actions">
          <button className="btn btn--plein" type="submit" disabled={envoi}>
            {envoi ? "Enregistrement…" : modeEdition ? "Enregistrer les modifications" : "Publier le projet"}
          </button>
          <Link to="/mentor/projets" className="btn">
            Annuler
          </Link>
        </div>
      </form>
    </>
  );
}
