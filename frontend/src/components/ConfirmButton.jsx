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