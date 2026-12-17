/** Attribut dérivé /score (0 à 100) : jauge colorée selon le niveau + valeur. */
export default function Score({ valeur }) {
  const largeur = Math.max(0, Math.min(100, valeur));
  const niveau = valeur >= 70 ? "eleve" : valeur >= 40 ? "moyen" : "faible";
  return (
    <span className={`score score--${niveau}`}>
      <span className="score__jauge" aria-hidden="true">
        <span className="score__valeur" style={{ width: `${largeur}%` }} />
      </span>
      <span>{valeur.toFixed(1)}</span>
    </span>
  );
}
