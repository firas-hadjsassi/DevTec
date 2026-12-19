import axiosClient from "./axiosClient";

export const getCompetences = () => axiosClient.get("/references/competences").then((r) => r.data);
export const creerCompetence = (libelle) =>
  axiosClient.post("/references/competences", { libelle }).then((r) => r.data);
export const supprimerCompetence = (id) => axiosClient.delete(`/references/competences/${id}`);
export const getNiveaux = () => axiosClient.get("/references/niveaux").then((r) => r.data);
export const getTaches = () => axiosClient.get("/references/taches").then((r) => r.data);
export const creerTache = (libelle) =>
  axiosClient.post("/references/taches", { libelle }).then((r) => r.data);
export const supprimerTache = (id) => axiosClient.delete(`/references/taches/${id}`);
export const creerSousTache = (tacheId, libelle) =>
  axiosClient.post(`/references/taches/${tacheId}/sous-taches`, { libelle }).then((r) => r.data);
export const supprimerSousTache = (tacheId, sousTacheId) =>
  axiosClient.delete(`/references/taches/${tacheId}/sous-taches/${sousTacheId}`);