/** En-tête commun à toutes les pages : fil d'Ariane, titre, description et actions. */
export default function PageHeader({ fil, titre, description, children }) {
  return (
    <header className="entete">
      <div>
        {fil && <p className="entete__fil">{fil}</p>}
        <h1>{titre}</h1>
        {description && <p className="entete__description">{description}</p>}
      </div>
      {children && <div className="entete__actions">{children}</div>}
    </header>
  );
}
