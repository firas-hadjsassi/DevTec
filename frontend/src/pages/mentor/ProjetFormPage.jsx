import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getProjet, createProjet, updateProjet } from "../../api/projetApi";
import {
  getCompetences,
  creerCompetence,
  supprimerCompetence,
  getTaches,
  creerTache,
  supprimerTache,
  creerSousTache,
  supprimerSousTache,
  getNiveaux,
} from "../../api/referenceApi";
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
  const [refTaches, setRefTaches] = useState([]);
  const [form, setForm] = useState(VIDE);
  const [nouvelObjectif, setNouvelObjectif] = useState("");
  const [sousObjectifSaisie, setSousObjectifSaisie] = useState({});
  const [nouvelleTacheProjet, setNouvelleTacheProjet] = useState("");
  const [nouvelleTache, setNouvelleTache] = useState("");
  const [sousTacheSaisie, setSousTacheSaisie] = useState({});
  const [nouvelleSousTacheReference, setNouvelleSousTacheReference] = useState({});
  const [nouvelleCompetence, setNouvelleCompetence] = useState("");

  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [envoiTache, setEnvoiTache] = useState(false);
  const [envoiSousTacheReference, setEnvoiSousTacheReference] = useState({});
  const [erreur, setErreur] = useState("");
  const [erreursChamps, setErreursChamps] = useState({});
  const envoiSousTacheActif = Object.values(envoiSousTacheReference).some(Boolean);

  useEffect(() => {
    Promise.all([getNiveaux(), getCompetences(), getTaches(), id ? getProjet(id) : Promise.resolve(null)])
      .then(([n, c, t, p]) => {
        setNiveaux(n);
        setRefCompetences(c);
        setRefTaches(t);
        if (p) {
          const tachesProjet = parseTaches(p.taches);
          const libellesConnus = new Set(t.map((tache) => tache.libelle.toLowerCase()));
          const tachesLegacy = tachesProjet
            .filter((tache) => {
              const libelle = tache.titre.toLowerCase();
              if (libellesConnus.has(libelle)) return false;
              libellesConnus.add(libelle);
              return true;
            })
            .map((tache) => ({ id: null, libelle: tache.titre, sousTaches: [], legacy: true }));
          setForm({
            titre: p.titre,
            nombrePlaces: p.nombrePlaces,
            objectifs: parseObjectifs(p.objectifs),
            niveauIds: n.filter((x) => p.niveaux.includes(x.libelle)).map((x) => x.id),
            competences: p.competences.map((cp) => ({ competenceId: cp.competenceId, poids: cp.poids })),
            taches: tachesProjet,
          });
          setRefTaches((taches) =>
            [...taches, ...tachesLegacy].sort((a, b) => a.libelle.localeCompare(b.libelle))
          );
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

  // ----- Tâches du référentiel et sous-tâches du projet -----
  const ajouterTache = async () => {
    const libelle = nouvelleTache.trim();
    if (!libelle || envoiTache) return;
    setErreur("");
    setEnvoiTache(true);
    try {
      const tache = await creerTache(libelle);
      setRefTaches((taches) =>
        [...taches, tache].sort((a, b) => a.libelle.localeCompare(b.libelle))
      );
      setForm((current) => ({
        ...current,
        taches: current.taches.some((x) => x.titre.toLowerCase() === tache.libelle.toLowerCase())
          ? current.taches
          : [...current.taches, {
            titre: tache.libelle,
            incluse: true,
            sousTaches: (tache.sousTaches || []).map((sousTache) => sousTache.libelle),
          }],
      }));
      setNouvelleTache("");
    } catch (err) {
      setErreur(getErrorMessage(err));
    } finally {
      setEnvoiTache(false);
    }
  };

  const toggleTache = (libelle) => {
    setForm((current) => {
      const existe = current.taches.some((tache) => tache.titre.toLowerCase() === libelle.toLowerCase());
      const tacheReference = refTaches.find((tache) => tache.libelle.toLowerCase() === libelle.toLowerCase());
      return {
        ...current,
        taches: existe
          ? current.taches.filter((tache) => tache.titre.toLowerCase() !== libelle.toLowerCase())
          : [...current.taches, {
            titre: libelle,
            incluse: true,
            sousTaches: (tacheReference?.sousTaches || []).map((sousTache) => sousTache.libelle),
          }],
      };
    });
  };

  const retirerTache = (index) => {
    setForm((current) => ({
      ...current,
      taches: current.taches.filter((_, i) => i !== index),
    }));
  };

  const ajouterTacheProjet = () => {
    const titre = nouvelleTacheProjet.trim();
    if (!titre) return;
    if (form.taches.some((tache) => tache.titre.toLowerCase() === titre.toLowerCase())) {
      setErreur("Cette tâche est déjà ajoutée au projet.");
      return;
    }
    setErreur("");
    setForm((current) => ({
      ...current,
      taches: [...current.taches, { titre, incluse: true, sousTaches: [] }],
    }));
    setNouvelleTacheProjet("");
  };

  const retirerTacheReference = async (tache) => {
    if (!tache.id) return;
    setErreur("");
    try {
      await supprimerTache(tache.id);
      setRefTaches((taches) => taches.filter((x) => x.id !== tache.id));
      setForm((current) => ({
        ...current,
        taches: current.taches.filter((x) => x.titre.toLowerCase() !== tache.libelle.toLowerCase()),
      }));
    } catch (err) {
      setErreur(getErrorMessage(err));
    }
  };

  const ajouterSousTacheReference = async (tache) => {
    const libelle = (nouvelleSousTacheReference[tache.id] || "").trim();
    if (!libelle || !tache.id || envoiSousTacheReference[tache.id]) return;
    setErreur("");
    setEnvoiSousTacheReference((current) => ({ ...current, [tache.id]: true }));
    try {
      const tacheMiseAJour = await creerSousTache(tache.id, libelle);
      setRefTaches((taches) => taches.map((x) => (x.id === tache.id ? tacheMiseAJour : x)));
      setForm((current) => ({
        ...current,
        taches: current.taches.map((x) =>
          x.titre.toLowerCase() === tache.libelle.toLowerCase()
            && !x.sousTaches.some((sousTache) => sousTache.toLowerCase() === libelle.toLowerCase())
            ? { ...x, sousTaches: [...x.sousTaches, libelle] }
            : x
        ),
      }));
      setNouvelleSousTacheReference((current) => ({ ...current, [tache.id]: "" }));
    } catch (err) {
      setErreur(getErrorMessage(err));
    } finally {
      setEnvoiSousTacheReference((current) => ({ ...current, [tache.id]: false }));
    }
  };

  const retirerSousTacheReference = async (tache, sousTache) => {
    if (!tache.id || !sousTache.id) return;
    setErreur("");
    try {
      await supprimerSousTache(tache.id, sousTache.id);
      setRefTaches((taches) =>
        taches.map((x) => x.id === tache.id
          ? { ...x, sousTaches: x.sousTaches.filter((s) => s.id !== sousTache.id) }
          : x)
      );
      setForm((current) => ({
        ...current,
        taches: current.taches.map((x) =>
          x.titre.toLowerCase() === tache.libelle.toLowerCase()
            ? { ...x, sousTaches: x.sousTaches.filter((s) => s.toLowerCase() !== sousTache.libelle.toLowerCase()) }
            : x
        ),
      }));
    } catch (err) {
      setErreur(getErrorMessage(err));
    }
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
            <label htmlFor="nouvelleTacheProjet">Tâches du projet</label>
            <div className="ligne-saisie">
              <input
                id="nouvelleTacheProjet"
                value={nouvelleTacheProjet}
                onChange={(e) => setNouvelleTacheProjet(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    ajouterTacheProjet();
                  }
                }}
                placeholder="Ex. Développement Front-End"
                maxLength={200}
              />
              <button type="button" className="btn" onClick={ajouterTacheProjet}>
                <Icone nom="plus" />
                Ajouter
              </button>
            </div>
          </div>

          {form.taches.length > 0 && (
            <ol className="editeur-arbre editeur-arbre--numerote mt">
              {form.taches.map((t, i) => (
                <li key={i} className="editeur-arbre__item">
                  <div className="editeur-arbre__entete">
                    <span className="editeur-arbre__titre">
                      <strong>{i + 1}. {t.titre}</strong>
                    </span>
                    <button
                      type="button"
                      className="btn btn--danger btn--icone"
                      onClick={() => retirerTache(i)}
                      title="Retirer la tâche du projet"
                      aria-label="Retirer la tâche du projet"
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
                      maxLength={200}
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
            </ol>
          )}

          <details className="referentiel-projet">
            <summary>Choisir ou gérer les tâches du référentiel</summary>
            <div className="referentiel-projet__contenu">
              <div className="champ">
                <label htmlFor="nouvelleTache">Ajouter une tâche au référentiel</label>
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
                    placeholder="Ex. Développement Front-End"
                    maxLength={200}
                  />
                  <button type="button" className="btn" onClick={ajouterTache} disabled={envoiTache}>
                    <Icone nom="plus" />
                    {envoiTache ? "Ajout…" : "Ajouter"}
                  </button>
                </div>
              </div>

          <div
            className="projet-form__tableau"
            role="region"
            aria-label="Liste des tâches du référentiel"
            tabIndex={0}
          >
            <table className="tableau tableau--compact">
              <thead>
                <tr>
                  <th style={{ width: 40 }}></th>
                  <th>Tâche et sous-tâches de référence</th>
                  <th style={{ width: 48 }}></th>
                </tr>
              </thead>
              <tbody>
                {refTaches.map((tache) => {
                  const cochee = form.taches.some(
                    (t) => t.titre.toLowerCase() === tache.libelle.toLowerCase()
                  );
                  return (
                    <tr key={tache.id || tache.libelle}>
                      <td>
                        <input
                          type="checkbox"
                          checked={cochee}
                          onChange={() => toggleTache(tache.libelle)}
                          aria-label={tache.libelle}
                        />
                      </td>
                      <td>
                        <strong>{tache.libelle}</strong>
                        {tache.legacy && <span className="secondaire"> · tâche existante</span>}
                        {tache.sousTaches.length > 0 && (
                          <ul className="editeur-arbre__sous">
                            {tache.sousTaches.map((sousTache) => (
                              <li key={sousTache.id} className="editeur-arbre__sous-item">
                                <span>{sousTache.libelle}</span>
                                <ConfirmButton
                                  className="btn btn--danger btn--icone btn--petit"
                                  titre="Supprimer cette sous-tâche du référentiel"
                                  message={`Supprimer « ${sousTache.libelle} » de « ${tache.libelle} » ?`}
                                  onConfirm={() => retirerSousTacheReference(tache, sousTache)}
                                  disabled={!tache.id}
                                >
                                  <Icone nom="supprimer" />
                                </ConfirmButton>
                              </li>
                            ))}
                          </ul>
                        )}
                        {tache.id && (
                          <div className="ligne-saisie editeur-arbre__ajout-sous">
                            <input
                              value={nouvelleSousTacheReference[tache.id] || ""}
                              onChange={(e) => setNouvelleSousTacheReference((current) => ({
                                ...current,
                                [tache.id]: e.target.value,
                              }))}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  ajouterSousTacheReference(tache);
                                }
                              }}
                              placeholder={`Ajouter une sous-tâche à « ${tache.libelle} »`}
                              maxLength={200}
                            />
                            <button
                              type="button"
                              className="btn btn--petit"
                              onClick={() => ajouterSousTacheReference(tache)}
                              disabled={envoiSousTacheReference[tache.id]}
                            >
                              <Icone nom="plus" />
                              {envoiSousTacheReference[tache.id] ? "Ajout…" : "Sous-tâche"}
                            </button>
                          </div>
                        )}
                      </td>
                      <td>
                        <ConfirmButton
                          titre="Supprimer cette tâche du référentiel"
                          message={`Supprimer « ${tache.libelle} » du référentiel ? Cette action est impossible si elle est utilisée dans un projet.`}
                          onConfirm={() => retirerTacheReference(tache)}
                          disabled={!tache.id}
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
            </div>
          </details>
        </section>

        <div className="actions">
          <button
            className="btn btn--plein"
            type="submit"
            disabled={envoi || envoiTache || envoiSousTacheActif}
          >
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
