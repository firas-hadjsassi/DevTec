import { Link } from "react-router-dom";
import PageHeader from "../components/PageHeader";

export default function NotFoundPage() {
  return (
    <>
      <PageHeader fil="Erreur 404" titre="Page introuvable" description="L'adresse demandée n'existe pas ou a été déplacée." />
      <Link to="/" className="btn">
        Retour aux offres de stage
      </Link>
    </>
  );
}
