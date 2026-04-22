import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="centered muted" style={{ padding: "2rem" }}>
        Cargando sesión…
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!user.email_verified_at) {
    return <Navigate to="/verify-pending" replace />;
  }

  if (roles?.length && !roles.includes(user.role)) {
    return <Navigate to="/app" replace />;
  }

  return children;
}
