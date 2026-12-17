import axiosClient from "./axiosClient";

export const getCompetences = () => axiosClient.get("/references/competences").then((r) => r.data);
export const creerCompetence = (libelle) =>
  axiosClient.post("/references/competences", { libelle }).then((r) => r.data);
export const supprimerCompetence = (id) => axiosClient.delete(`/references/competences/${id}`);
export const getNiveaux = () => axiosClient.get("/references/niveaux").then((r) => r.data);