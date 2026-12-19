/** "2026-06-01" → "01/06/2026" */
export function formatDate(iso) {
  if (!iso) return "";
  const [annee, mois, jour] = iso.split("-");
  return `${jour}/${mois}/${annee}`;
}

/** Durée lisible entre deux dates ISO */
export function duree(debut, fin) {
  const jours = Math.round((new Date(fin) - new Date(debut)) / 86400000) + 1;
  const mois = Math.round(jours / 30);
  return mois >= 1 ? `${mois} mois` : `${jours} jours`;
}

const NIVEAUX = {
  LICENCE: "Licence",
  MASTERE: "Mastère",
  INGENIEUR: "Ingénieur",
};

/** "MASTERE" → "Mastère" */
export function libelleNiveau(niveau) {
  return NIVEAUX[niveau] ?? niveau;
}

const ROLES = {
  ADMIN: "Administrateur",
  RH: "Agent RH",
  MENTOR: "Mentor",
};

/** "RH" → "Agent RH" */
export function libelleRole(role) {
  return ROLES[role] ?? role;
}

/** Date du jour au format ISO local ("2026-11-21"). */
function aujourdhuiIso() {
  const d = new Date();
  const mois = String(d.getMonth() + 1).padStart(2, "0");
  const jour = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mois}-${jour}`;
}

/**
 * Même règle que CandidatureService : les candidatures sont reçues
 * jusqu'à la veille du début du stage.
 */
export function candidaturesOuvertes(dateDebut, candidaturesCloses = false) {
  return !candidaturesCloses && aujourdhuiIso() < dateDebut;
}

/** Places réservées / places proposées ; Complet quand la limite est atteinte. */
export function libellePlaces(projet) {
  const total = projet.nombrePlaces ?? 0;
  const reservees = Math.max(0, total - (projet.placesRestantes ?? 0));
  return reservees >= total ? `${reservees} / ${total} (Complet)` : `${reservees} / ${total}`;
}
