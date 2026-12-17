import axios from "axios";

export const API_URL = "http://localhost:8080/api";

const axiosClient = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

axiosClient.interceptors.request.use((config) => {
  const saved = localStorage.getItem("auth");
  if (saved) {
    const { token } = JSON.parse(saved);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem("auth")) {
      localStorage.removeItem("auth");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error) {
  if (!error.response) {
    return "Serveur injoignable : vérifiez que Spring Boot est démarré.";
  }
  return error.response.data?.message ?? "Une erreur est survenue.";
}

export function getFieldErrors(error) {
  return error.response?.data?.erreurs ?? {};
}

export default axiosClient;