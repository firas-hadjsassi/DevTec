import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getConvention } from "../../api/conventionApi";
import { getErrorMessage } from "../../api/axiosClient";
import ErrorMessage from "../../components/ErrorMessage";
import { formatDate } from "../../utils/format";
import Icone from "../../components/Icone";

/** Convention de stage imprimable (Annexe 2). */
export default function ConventionDetailPage() {
  const { id } = useParams();
  const [c, setC] = useState(null);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    getConvention(id)
      .then(setC)
      .catch((err) => setErreur(getErrorMessage(err)));
  }, [id]);

  if (erreur) return <ErrorMessage message={erreur} />;
  if (!c) return <p className="discret">Chargement…</p>;

  return (
    <>
      <div className="actions no-print" style={{ marginBottom: "1.25rem" }}>
        <Link to="/rh/conventions" className="btn">
          <Icone nom="retour" />
          Conventions
        </Link>
        <button type="button" className="btn btn--plein" onClick={() => window.print()}>
          <Icone nom="imprimer" />
          Imprimer
        </button>
      </div>

      <article className="document">
        <div className="document__entete">
          <div>
            <strong>DevTec</strong>
            123 Rue de l'Innovation, 3000 Sfax
          </div>
          <div style={{ textAlign: "right" }}>
            Convention n°
            <strong className="code">{c.numero}</strong>
          </div>
        </div>

        <h1>Convention de stage</h1>

        <h2>1. Informations générales</h2>
        <ul>
          <li>Entreprise : DevTec</li>
          <li>Adresse : 123 Rue de l'Innovation, 3000 Sfax</li>
          <li>Stagiaire : {c.stagiaire}</li>
          <li>E-mail : {c.emailStagiaire}</li>
        </ul>

        <h2>2. Description du stage</h2>
        <ul>
          <li>Titre du projet : {c.projetTitre}</li>
          <li>Objectifs : {c.objectifs || "—"}</li>
          <li>
            Durée : du {formatDate(c.dateDebut)} au {formatDate(c.dateFin)}
          </li>
        </ul>

        <h2>3. Encadrement</h2>
        <ul>
          <li>Mentor : {c.mentorNom}</li>
          <li>Rôle : {c.mentorSpecialite || "—"}</li>
        </ul>

        <h2>4. Conditions de travail</h2>
        <ul>
          <li>Horaires : du lundi au vendredi, de 9h à 17h</li>
          <li>Lieu : locaux de DevTec</li>
        </ul>

        <h2>5. Obligations du stagiaire</h2>
        <ul>
          <li>Tâches : réaliser toutes les tâches définies dans le projet</li>
          <li>Comportement : respecter les règles internes de l'entreprise</li>
        </ul>

        <h2>6. Obligations de l'entreprise</h2>
        <ul>
          <li>Supervision : fournir un encadrement et une formation adaptés</li>
          <li>Évaluation : réaliser des évaluations hebdomadaires et finales</li>
        </ul>

        <h2>7. Confidentialité</h2>
        <p>Le stagiaire s'engage à ne pas divulguer les informations confidentielles de l'entreprise.</p>

        <p className="document__date">Fait à Sfax, le {formatDate(c.dateCreation)}</p>

        <div className="signatures">
          <div className="signature">Signature du stagiaire</div>
          <div className="signature">Signature du mentor</div>
        </div>
        <div className="signature signature--centre">Signature du Directeur Général</div>
      </article>
    </>
  );
}
