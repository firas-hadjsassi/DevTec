const LIBELLES = {
  EN_ATTENTE: "En attente",
  ACCEPTEE: "Acceptée",
  REFUSEE: "Refusée",
};

/** Statut d'une candidature («enumeration» StatutCandidature). */
export default function Statut({ valeur }) {
  return <span className={`statut statut--${valeur.toLowerCase()}`}>{LIBELLES[valeur] ?? valeur}</span>;
}
