import axiosClient from "./axiosClient";

export const soumettreCandidature = (candidature, cv) => {
  const formulaire = new FormData();
  formulaire.append("candidature", new Blob([JSON.stringify(candidature)], { type: "application/json" }));
  formulaire.append("cv", cv);
  return axiosClient
    .post("/candidatures", formulaire, { headers: { "Content-Type": "multipart/form-data" } })
    .then((r) => r.data);
};

export const getCandidatures = (params = {}) =>
  axiosClient.get("/candidatures", { params }).then((r) => r.data);

export const getMesStagiaires = () =>
  axiosClient.get("/candidatures/mes-stagiaires").then((r) => r.data);

export const getCandidaturesTriees = (projetId) =>
  axiosClient.get(`/candidatures/projet/${projetId}/tri`).then((r) => r.data);

export const telechargerCvCandidature = (id) =>
  axiosClient.get(`/candidatures/${id}/cv`, { responseType: "blob" }).then((r) => r.data);