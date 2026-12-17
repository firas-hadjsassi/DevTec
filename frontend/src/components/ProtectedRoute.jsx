import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth, HOME_BY_ROLE } from "../context/AuthContext";

export default function ProtectedRoute({ roles }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={HOME_BY_ROLE[user.role] ?? "/"} replace />;
  }

  return <Outlet />;
}