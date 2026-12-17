const PREFIXE_SOUS = "- ";

/**
 * Découpe le texte d'objectifs en liste hiérarchique :
 *   [{ titre: string, sousObjectifs: string[] }]
 * Chaque ligne commençant par "- " ou "• " est un sous-objectif de l'objectif précédent.
 */
export function parseObjectifs(texte) {
  if (!texte || !texte.trim()) return [];
  const lignes = texte
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const result = [];
  for (const ligne of lignes) {
    const estSous = /^[-•*]\s+/.test(ligne);
    if (estSous && result.length > 0) {
      result[result.length - 1].sousObjectifs.push(ligne.replace(/^[-•*]\s+/, "").trim());
    } else {
      const titre = ligne.replace(/^\d+[.)]\s+/, "").replace(/^[-•*]\s+/, "").trim();
      if (titre) {
        result.push({ titre, sousObjectifs: [] });
      }
    }
  }
  return result;
}

/** Sérialise la liste hiérarchique d'objectifs vers la colonne TEXT `objectifs`. */
export function serializeObjectifs(objectifs) {
  const lignes = [];
  for (const obj of objectifs) {
    const titre = obj.titre.trim();
    if (!titre) continue;
    lignes.push(titre);
    for (const sous of obj.sousObjectifs || []) {
      const s = sous.trim();
      if (s) lignes.push(`${PREFIXE_SOUS}${s}`);
    }
  }
  return lignes.join("\n");
}

/**
 * Découpe la liste de tâches (API) en arbre :
 *   [{ titre: string, incluse: boolean, sousTaches: string[] }]
 * Les libellés commençant par "- " sont rattachés comme sous-tâches de la tâche précédente.
 */
export function parseTaches(tachesApi) {
  if (!Array.isArray(tachesApi) || tachesApi.length === 0) return [];
  const result = [];
  for (const t of tachesApi) {
    const libelle = (typeof t === "string" ? t : t?.libelle || "").trim();
    if (!libelle) continue;
    const estSous = /^[-•*]\s+/.test(libelle);
    if (estSous && result.length > 0) {
      result[result.length - 1].sousTaches.push(libelle.replace(/^[-•*]\s+/, "").trim());
    } else {
      result.push({
        titre: libelle.replace(/^[-•*]\s+/, "").trim(),
        incluse: true,
        sousTaches: [],
      });
    }
  }
  return result;
}

/** Aplatit les tâches et sous-tâches incluses pour l'envoi à l'API (`List<String>`). */
export function serializeTaches(taches) {
  const libelles = [];
  for (const t of taches) {
    if (t.incluse === false) continue;
    const titre = t.titre.trim();
    if (!titre) continue;
    libelles.push(titre);
    for (const sous of t.sousTaches || []) {
      const s = sous.trim();
      if (s) libelles.push(`${PREFIXE_SOUS}${s}`);
    }
  }
  return libelles;
}
