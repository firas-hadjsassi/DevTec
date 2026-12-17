import axiosClient from "./axiosClient";

export const getProjets = () => axiosClient.get("/projets").then((r) => r.data);
export const getTousProjets = () => axiosClient.get("/projets/tous").then((r) => r.data);
export const getProjet = (id) => axiosClient.get(`/projets/${id}`).then((r) => r.data);
export const getMesProjets = () => axiosClient.get("/projets/mes-projets").then((r) => r.data);
export const createProjet = (projet) => axiosClient.post("/projets", projet).then((r) => r.data);
export const updateProjet = (id, projet) => axiosClient.put(`/projets/${id}`, projet).then((r) => r.data);
export const validerProjet = (id, dates) => axiosClient.put(`/projets/${id}/valider`, dates).then((r) => r.data);
export const annulerProjet = (id) => axiosClient.delete(`/projets/${id}/annuler`);
export const deleteProjet = (id) => axiosClient.delete(`/projets/${id}`);

export const addTache = (projetId, libelle) =>
  axiosClient.post(`/projets/${projetId}/taches`, { libelle }).then((r) => r.data);
export const deleteTache = (projetId, tacheId) =>
  axiosClient.delete(`/projets/${projetId}/taches/${tacheId}`);