import axiosClient from "./axiosClient";

export const getMentors = () => axiosClient.get("/mentors").then((r) => r.data);
export const createMentor = (mentor) => axiosClient.post("/mentors", mentor).then((r) => r.data);
export const updateMentor = (id, mentor) => axiosClient.put(`/mentors/${id}`, mentor).then((r) => r.data);
export const deleteMentor = (id) => axiosClient.delete(`/mentors/${id}`);