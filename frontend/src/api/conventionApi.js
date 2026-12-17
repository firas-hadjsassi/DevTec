import axiosClient from "./axiosClient";

export const getConventions = () => axiosClient.get("/conventions").then((r) => r.data);
export const getConvention = (id) => axiosClient.get(`/conventions/${id}`).then((r) => r.data);

export const genererConvention = (candidatureId) =>
  axiosClient.post(`/conventions/candidature/${candidatureId}`).then((r) => r.data);