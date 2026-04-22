import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../api/client";
import { formatApiError } from "../api/formatApiError";
import { AsyncActionButton } from "../components/AsyncActionButton";

/**
 * Recuperación unificada: pedir código (forgot-password) + restablecer (reset-password).
 * Sirve en /reset-password y /forgot-password.
 */
export function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [sendBusy, setSendBusy] = useState(false);
  const [sendError, setSendError] = useState(null);
  const [codeHintSent, setCodeHintSent] = useState(false);
  const [codeValidMinutes, setCodeValidMinutes] = useState(30);

  useEffect(() => {
    const st = location.state;
    const fromStateEmail = typeof st?.email === "string" ? st.email.trim() : "";
    if (fromStateEmail) {
      setEmail(fromStateEmail);
    }
    if (st?.codeSent) {
      setCodeHintSent(true);
    }
  }, [location.key, location.state]);

  const sendResetCode = async () => {
    const em = email.trim();
    if (!em) {
      setSendError("Escribe tu correo.");
      return;
    }
    setSendError(null);
    setSendBusy(true);
    try {
      const { data } = await api.post("/auth/forgot-password", { email: em });
      if (typeof data?.code_valid_minutes === "number") {
        setCodeValidMinutes(data.code_valid_minutes);
      }
      setCodeHintSent(true);
      setCode("");
    } catch (e) {
      setSendError(formatApiError(e));
    } finally {
      setSendBusy(false);
    }
  };

  const showSentHint = codeHintSent || Boolean(location.state?.codeSent);

  const setCodeDigits = (raw) => {
    const digits = String(raw ?? "").replace(/\D/g, "").slice(0, 6);
    setCode(digits);
  };

  return (
    <div className="auth-card">
      <h1>Recuperar contraseña</h1>

      {showSentHint && (
        <div className="result-banner ok result-banner--prose" style={{ marginBottom: "1rem" }}>
          <p>
            Revisa la bandeja de <strong>{email.trim() || "tu correo"}</strong> (y spam). Copia el código de{" "}
            <strong>6 cifras</strong>. Caduca a los <strong>{codeValidMinutes} minutos</strong>. Complétalo en el paso 2.
          </p>
        </div>
      )}

      <section style={{ marginBottom: "1.35rem" }}>
        <h2 className="small-heading" style={{ marginTop: 0 }}>
          1. Pedir código al correo
        </h2>
        <p className="muted small">Usa el mismo correo con el que te registraste.</p>
        <label>
          Correo
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        {sendError && (
          <div className="result-banner error result-banner--prose" style={{ marginBottom: "0.5rem" }}>
            <p>{sendError}</p>
          </div>
        )}
        <button
          type="button"
          className="btn primary"
          style={{ marginTop: "0.25rem" }}
          disabled={sendBusy || !email.trim()}
          onClick={() => void sendResetCode()}
        >
          {sendBusy ? "Enviando…" : "Enviar código al correo"}
        </button>
      </section>

      <section>
        <h2 className="small-heading">2. Código y nueva contraseña</h2>
        <p className="muted small">
          <strong>Código de 6 números</strong> del correo, luego la nueva contraseña (el correo es el del paso 1).
        </p>
        <label className="recovery-code-label">
          Código de 6 dígitos
          <input
            className="recovery-code-input"
            value={code}
            onChange={(e) => setCodeDigits(e.target.value)}
            onPaste={(e) => {
              e.preventDefault();
              const pasted = e.clipboardData?.getData("text") ?? "";
              setCodeDigits(pasted);
            }}
            maxLength={6}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="______"
            spellCheck={false}
          />
        </label>
        <label>
          Nueva contraseña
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
            const em = email.trim();
            if (!em) {
              throw new Error("Escribe y confirma tu correo en el paso 1.");
            }
            const digits = code.replace(/\D/g, "");
            if (digits.length !== 6) {
              throw new Error("El código del correo debe tener 6 dígitos.");
            }
            if (!password || !passwordConfirmation) {
              throw new Error("Escribe y confirma la nueva contraseña.");
            }
            if (password !== passwordConfirmation) {
              throw new Error("La confirmación de contraseña no coincide.");
            }
            const { data } = await api.post("/auth/reset-password", {
              email: em,
              code: digits,
              password,
              password_confirmation: passwordConfirmation,
            });
            window.setTimeout(() => navigate("/login", { replace: true }), 900);
            return data;
          }}
        >
          Guardar nueva contraseña
        </AsyncActionButton>
      </section>

      <p className="muted small" style={{ marginTop: "1rem" }}>
        <Link to="/login">← Volver al inicio de sesión</Link>
      </p>
    </div>
  );
}
