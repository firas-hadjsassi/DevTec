import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getCandidatures } from "../../api/candidatureApi";
import { getConventions } from "../../api/conventionApi";
import { getMentors } from "../../api/mentorApi";
import { getProjets } from "../../api/projetApi";
import { getErrorMessage } from "../../api/axiosClient";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";

/** Vue d'ensemble du service RH. */
export default function RhDashboard() {
  const [stats, setStats] = useState(null);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    Promise.all([getCandidatures(), getConventions(), getMentors(), getProjets()])
      .then(([candidatures, conventions, mentors, projets]) =>
        setStats({
          projets: projets.length,
          candidatures: candidatures.length,
          acceptees: candidatures.filter((c) => c.statut === "ACCEPTEE").length,
          refusees: candidatures.filter((c) => c.statut === "REFUSEE").length,
          conventions: conventions.length,
          mentors: mentors.length,
        })
      )
      .catch((err) => setErreur(getErrorMessage(err)));
  }, []);

  if (erreur) return <ErrorMessage message={erreur} />;
  if (!stats) return <p className="discret">Chargement…</p>;

  const chiffres = [
    { libelle: "Projets publiés", valeur: stats.projets, to: "/" },
    { libelle: "Candidatures reçues", valeur: stats.candidatures, to: "/rh/candidatures" },
    { libelle: "Stagiaires retenus", valeur: stats.acceptees, to: "/rh/stagiaires" },
    { libelle: "Candidatures refusées", valeur: stats.refusees, to: "/rh/candidatures" },
    { libelle: "Conventions établies", valeur: stats.conventions, to: "/rh/conventions" },
    { libelle: "Mentors", valeur: stats.mentors, to: "/rh/mentors" },
  ];

  return (
    <>
      <PageHeader fil="Service RH" titre="Tableau de bord" />

      <div className="chiffres">
        {chiffres.map((c) => (
          <Link key={c.libelle} to={c.to} className="chiffre">
            <span className="chiffre__valeur">{c.valeur}</span>
            <span className="chiffre__libelle">{c.libelle}</span>
          </Link>
        ))}
      </div>

      <section className="bloc">
        <h2 className="bloc__titre">Déroulement d'une session de recrutement</h2>
        <ol className="liste-numerotee">
          <li>
            <span className="liste-numerotee__texte">
              Les équipes techniques proposent leurs projets ; chaque projet est confié à un mentor.
            </span>
          </li>
          <li>
            <span className="liste-numerotee__texte">
              Le catalogue est publié et les candidatures sont reçues jusqu'à la date limite.
            </span>
          </li>
          <li>
            <span className="liste-numerotee__texte">
              <Link to="/rh/candidatures">Consulter les candidatures</Link> et leurs décisions automatiques, calculées
              selon le niveau d'études et les compétences requises.
            </span>
          </li>
          <li>
            <span className="liste-numerotee__texte">
              <Link to="/rh/stagiaires">Établir la convention</Link> de chaque stagiaire retenu.
            </span>
          </li>
          <li>
            <span className="liste-numerotee__texte">
              <Link to="/rh/conventions">Imprimer les conventions</Link> en deux exemplaires pour signature par le
              directeur général, le mentor et le stagiaire.
            </span>
          </li>
        </ol>
      </section>
    </>
  );
}
