/**
 * Affiche une erreur renvoyée par Spring Boot.
 * message : texte principal ; erreurs : { champ: "message" } (erreurs de validation)
 */
export default function ErrorMessage({ message, erreurs }) {
  if (!message) return null;

  const liste = Object.entries(erreurs ?? {});

  return (
    <div className="avis avis--erreur" role="alert">
      {message}
      {liste.length > 0 && (
        <ul>
          {liste.map(([champ, msg]) => (
            <li key={champ}>{msg}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
