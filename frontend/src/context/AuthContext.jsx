/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState } from "react";
import * as authApi from "../api/authApi";

const AuthContext = createContext(null);

/** Page d'accueil de chaque rôle après connexion */
export const HOME_BY_ROLE = {
  RH: "/rh",
  MENTOR: "/mentor/projets",
  ADMIN: "/admin/comptes",
};

function lireSession() {
  try {
    return JSON.parse(localStorage.getItem("auth"));
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(lireSession);

  const login = async (identifiant, mdp) => {
    const data = await authApi.login(identifiant, mdp);
    localStorage.setItem("auth", JSON.stringify(data));
    setUser(data);
    return data;
  };

  const updateSession = (profil) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = {
        ...prev,
        token: profil.token || prev.token,
        login: profil.login ?? prev.login,
        nom: profil.nom ?? prev.nom,
        role: profil.role ?? prev.role,
        profilId: profil.profilId ?? prev.profilId,
      };
      localStorage.setItem("auth", JSON.stringify(next));
      return next;
    });
  };

  const logout = () => {
    localStorage.removeItem("auth");
    setUser(null);
  };

  const hasRole = (...roles) => !!user && roles.includes(user.role);

  const value = {
    user,
    isAuthenticated: !!user,
    login,
    updateSession,
    logout,
    hasRole,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth doit être utilisé à l'intérieur de <AuthProvider>");
  }
  return context;
}