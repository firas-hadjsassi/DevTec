import axiosClient from "./axiosClient";

export async function login(login, mdp) {
  const { data } = await axiosClient.post("/auth/login", { login, mdp });
  return data;
}

export async function getProfil() {
  const { data } = await axiosClient.get("/auth/profil");
  return data;
}

export async function updateProfil(payload) {
  const { data } = await axiosClient.put("/auth/profil", payload);
  return data;
}