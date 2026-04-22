import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { AsyncActionButton } from "../components/AsyncActionButton";
import { useAuth } from "../auth/AuthContext";

export function LoginPage() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname ?? "/app";
  const registrationOk = location.state?.registrationOk;

  useEffect(() => {
    const pre = location.state?.loginEmail;
    if (typeof pre === "string" && pre.trim()) {
      setEmail((cur) => (cur.trim() ? cur : pre.trim()));
    }
  }, [location.state?.loginEmail]);

  if (user?.email_verified_at) {
    return <Navigate to="/app" replace />;
  }
  if (user && !user.email_verified_at) {
    return <Navigate to="/verify-pending" replace />;
  }

  return (
    <div className="auth-card">
      <h1>Iniciar sesión</h1>
      {registrationOk && (
        <div className="result-banner ok" style={{ marginBottom: "1rem" }}>
          <span>{registrationOk}</span>
          <button
            type="button"
            className="linkish"
            onClick={() => navigate("/login", { replace: true, state: {} })}
          >
            Cerrar
          </button>
        </div>
      )}
      <label>
        Correo
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
      </label>
      <label>
        Contraseña
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
        />
      </label>
      <AsyncActionButton
        onClick={async () => {
          const em = email.trim();
          const pw = password;
          if (!em || !pw) {
            throw new Error("Escribe el correo y la contraseña.");
          }
          const u = await login(em, pw);
          if (!u?.email_verified_at) {
            navigate("/verify-pending", { replace: true });
          } else {
            navigate(from, { replace: true });
          }
          return { message: "Sesión iniciada." };
        }}
      >
        Entrar
      </AsyncActionButton>
      <p className="muted small">
        <Link to="/reset-password">¿Olvidaste la contraseña o tienes código de recuperación?</Link>
      </p>
      <p className="muted small">
        ¿No tienes cuenta? <Link to="/register">Registrarse</Link>
      </p>
    </div>
  );
}
