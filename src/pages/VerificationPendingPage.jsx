import { Navigate } from "react-router-dom";
import api from "../api/client";
import { AsyncActionButton } from "../components/AsyncActionButton";
import { useAuth } from "../auth/AuthContext";

export function VerificationPendingPage() {
  const { user, logout } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (user.email_verified_at) {
    return <Navigate to="/app" replace />;
  }

  return (
    <div className="auth-card">
      <h1>Confirma tu correo</h1>
      <p className="muted">
        Enviamos un enlace a <strong>{user.email}</strong>. También puedes reenviar el correo de
        verificación.
      </p>
      <AsyncActionButton
        onClick={async () => {
          const { data } = await api.post("/auth/email/resend");
          return data;
        }}
      >
        Reenviar correo
      </AsyncActionButton>
      <p>
        <button type="button" className="linkish" onClick={() => logout()}>
          Cerrar sesión
        </button>
      </p>
    </div>
  );
}
