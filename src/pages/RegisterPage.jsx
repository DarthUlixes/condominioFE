import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import api from "../api/client";
import { formatApiError } from "../api/formatApiError";
import { AsyncActionButton } from "../components/AsyncActionButton";
import { useAuth } from "../auth/AuthContext";

export function RegisterPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [departments, setDepartments] = useState([]);
  const [deptLoadError, setDeptLoadError] = useState(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [departmentId, setDepartmentId] = useState("");

  useEffect(() => {
    (async () => {
      setDeptLoadError(null);
      try {
        const { data } = await api.get("/departments");
        const list = Array.isArray(data) ? data : [];
        setDepartments(list);
        if (list[0]) {
          setDepartmentId(String(list[0].id));
        }
      } catch (e) {
        setDepartments([]);
        setDeptLoadError(formatApiError(e));
      }
    })();
  }, []);

  if (user) {
    return <Navigate to="/app" replace />;
  }

  return (
    <div className="auth-card">
      <h1>Registro</h1>
      {deptLoadError && (
        <div className="result-banner error" style={{ marginBottom: "0.75rem" }}>
          No se pudieron cargar los departamentos: {deptLoadError}
        </div>
      )}
      <label>
        Nombre
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        Correo
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label>
        Departamento
        <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.code} — {d.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Contraseña
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
        />
      </label>
      <label>
        Confirmar contraseña
        <input
          type="password"
          value={passwordConfirmation}
          onChange={(e) => setPasswordConfirmation(e.target.value)}
          autoComplete="new-password"
        />
      </label>
      <AsyncActionButton
        onClick={async () => {
          const nm = name.trim();
          const em = email.trim();
          if (!nm) {
            throw new Error("Escribe tu nombre.");
          }
          if (!em) {
            throw new Error("Escribe un correo electrónico.");
          }
          if (!password || !passwordConfirmation) {
            throw new Error("Escribe y confirma la contraseña.");
          }
          if (password !== passwordConfirmation) {
            throw new Error("La confirmación de contraseña no coincide.");
          }
          if (!departmentId) {
            throw new Error("Elige un departamento (si no cargan, revisa la API o recarga la página).");
          }
          const { data } = await api.post("/auth/register", {
            name: nm,
            email: em,
            password,
            password_confirmation: passwordConfirmation,
            department_id: Number(departmentId),
          });
          navigate("/login", {
            replace: true,
            state: { registrationOk: data.message, loginEmail: em },
          });
          return data;
        }}
      >
        Crear cuenta
      </AsyncActionButton>
      <p className="muted small">
        ¿Ya tienes cuenta? <Link to="/login">Iniciar sesión</Link>
      </p>
    </div>
  );
}
