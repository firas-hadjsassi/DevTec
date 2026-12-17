import { useEffect, useState } from "react";
import { getMentors, createMentor, updateMentor, deleteMentor } from "../../api/mentorApi";
import { getErrorMessage, getFieldErrors } from "../../api/axiosClient";
import ErrorMessage from "../../components/ErrorMessage";
import ConfirmButton from "../../components/ConfirmButton";
import PageHeader from "../../components/PageHeader";
import Icone from "../../components/Icone";

const VIDE = { nom: "", specialite: "", login: "", mdp: "" };

/** Cas « gérer mentors ». */
export default function MentorsPage() {
  const [mentors, setMentors] = useState([]);
  const [form, setForm] = useState(VIDE);
  const [editId, setEditId] = useState(null);
  const [version, setVersion] = useState(0);
  const [erreur, setErreur] = useState("");
  const [erreursChamps, setErreursChamps] = useState({});
  const [message, setMessage] = useState("");

  useEffect(() => {
    getMentors()
      .then(setMentors)
      .catch((err) => setErreur(getErrorMessage(err)));
  }, [version]);

  const resetMessages = () => {
    setErreur("");
    setErreursChamps({});
    setMessage("");
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const annuler = () => {
    setForm(VIDE);
    setEditId(null);
    resetMessages();
  };

  const editer = (m) => {
    resetMessages();
    setEditId(m.id);
    setForm({ nom: m.nom, specialite: m.specialite ?? "", login: m.login, mdp: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    resetMessages();
    try {
      if (editId) {
        await updateMentor(editId, form);
        setMessage("Mentor modifié.");
      } else {
        await createMentor(form);
        setMessage("Mentor ajouté avec son compte de connexion.");
      }
      setForm(VIDE);
      setEditId(null);
      setVersion((v) => v + 1);
    } catch (err) {
      setErreur(getErrorMessage(err));
      setErreursChamps(getFieldErrors(err));
    }
  };

  const supprimer = async (id) => {
    resetMessages();
    try {
      await deleteMentor(id);
      setMessage("Mentor supprimé.");
      setVersion((v) => v + 1);
    } catch (err) {
      setErreur(getErrorMessage(err));
    }
  };

  return (
    <>
      <PageHeader
        fil="Service RH"
        titre="Mentors"/>

      <ErrorMessage message={erreur} erreurs={erreursChamps} />
      {message && <div className="avis avis--succes">{message}</div>}

      <section className="bloc">
        <h2 className="bloc__titre">{editId ? "Modifier le mentor" : "Ajouter un mentor"}</h2>
        <form className="formulaire" onSubmit={handleSubmit}>
          <div className="grille-2">
            <div className="champ">
              <label htmlFor="nom">Nom</label>
              <input id="nom" name="nom" value={form.nom} onChange={handleChange} required />
            </div>
            <div className="champ">
              <label htmlFor="specialite">Spécialité</label>
              <input id="specialite" name="specialite" value={form.specialite} onChange={handleChange} />
            </div>
            <div className="champ">
              <label htmlFor="login">Login</label>
              <input id="login" name="login" value={form.login} onChange={handleChange} required />
            </div>
            <div className="champ">
              <label htmlFor="mdp">Mot de passe</label>
              <input
                id="mdp"
                name="mdp"
                type="password"
                value={form.mdp}
                onChange={handleChange}
                required={!editId}
                minLength={4}
              />
              {editId && <span className="champ__aide">Laisser vide pour conserver le mot de passe actuel.</span>}
            </div>
          </div>
          <div className="actions">
            <button className="btn btn--plein" type="submit">
              {editId ? "Enregistrer" : "Ajouter"}
            </button>
            {editId && (
              <button className="btn" type="button" onClick={annuler}>
                Annuler
              </button>
            )}
          </div>
        </form>
      </section>

      {mentors.length === 0 ? (
        <p className="vide">Aucun mentor enregistré.</p>
      ) : (
        <div className="tableau-conteneur">
          <table className="tableau">
            <thead>
              <tr>
                <th>Nom</th>
                <th>Spécialité</th>
                <th>Login</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {mentors.map((m) => (
                <tr key={m.id}>
                  <td className="principal">{m.nom}</td>
                  <td>{m.specialite || "—"}</td>
                  <td className="code">{m.login}</td>
                  <td>
                    <div className="actions">
                      <button
                        type="button"
                        className="btn btn--icone"
                        onClick={() => editer(m)}
                        title="Modifier le mentor"
                        aria-label="Modifier le mentor"
                      >
                        <Icone nom="modifier" />
                      </button>
                      <ConfirmButton
                        titre="Supprimer le mentor"
                        message={`Supprimer le mentor ${m.nom} et son compte ?`}
                        onConfirm={() => supprimer(m.id)}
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
