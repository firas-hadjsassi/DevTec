const LIBELLES = {
  EN_ATTENTE: "En attente",
  ACCEPTEE: "Acceptée",
  REFUSEE: "Refusée",
};

export default function Statut({ valeur }) {
  return <span className={`statut statut--${valeur.toLowerCase()}`}>{LIBELLES[valeur] ?? valeur}</span>;
}
