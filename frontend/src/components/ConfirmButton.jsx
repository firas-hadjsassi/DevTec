/**
 * Bouton qui demande une confirmation avant d'exécuter l'action.
 * titre : libellé lu par les lecteurs d'écran et affiché au survol (boutons icône).
 */
export default function ConfirmButton({
  message = "Confirmer cette action ?",
  onConfirm,
  className = "btn btn--danger btn--icone",
  titre,
  disabled = false,
  children,
}) {
  const handleClick = () => {
    if (window.confirm(message)) onConfirm();
  };

  return (
    <button
      type="button"
      className={className}
      onClick={handleClick}
      disabled={disabled}
      title={titre}
      aria-label={titre}
    >
      {children}
    </button>
  );
}
