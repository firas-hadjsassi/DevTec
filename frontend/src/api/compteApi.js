import axiosClient from "./axiosClient";

/** [{ id, login, role, nom }] — le mot de passe n'est jamais renvoyé */
export const getComptes = () => axiosClient.get("/comptes").then((r) => r.data);

/** { login, mdp, role, nom, specialite } : crée aussi l'AgentRH ou le Mentor selon le rôle */
export const createCompte = (compte) => axiosClient.post("/comptes", compte).then((r) => r.data);

export const modifierCompte = (id, compte) =>
  axiosClient.put(`/comptes/${id}`, compte).then((r) => r.data);

export const changerMotDePasse = (id, mdp) => axiosClient.put(`/comptes/${id}/mdp`, { mdp });

export const deleteCompte = (id) => axiosClient.delete(`/comptes/${id}`);