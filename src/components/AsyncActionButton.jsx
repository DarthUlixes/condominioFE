import { useRef, useState } from "react";
import { CSSTransition, SwitchTransition } from "react-transition-group";
import { formatApiError } from "../api/formatApiError";

export function AsyncActionButton({
  children,
  onClick,
  className = "",
  disabled = false,
  type = "button",
}) {
  const [phase, setPhase] = useState("idle");
  const [feedback, setFeedback] = useState(null);
  const btnSlotRef = useRef(null);

  const handle = async () => {
    setFeedback(null);
    setPhase("loading");
    try {
      const result = await onClick();
      const msg =
        result?.message ??
        (typeof result === "string"
          ? result
          : "Operación completada correctamente.");
      setFeedback({ ok: true, text: msg });
      setPhase("done");
    } catch (e) {
      setFeedback({ ok: false, text: formatApiError(e) });
      setPhase("error");
    }
  };

  const reset = () => {
    setPhase("idle");
    setFeedback(null);
  };

  const showFeedback = phase === "done" || phase === "error";

  return (
    <div className="async-action">
      <SwitchTransition mode="out-in">
        <CSSTransition
          nodeRef={btnSlotRef}
          key={phase}
          timeout={220}
          classNames="async-btn-swap"
        >
          <div ref={btnSlotRef} className="async-btn-slot">
            {phase === "loading" ? (
              <button type="button" className={`btn ${className}`} disabled>
                Cargando...
              </button>
            ) : (
              <button
                type={type}
                className={`btn ${className}`}
                disabled={disabled}
                onClick={handle}
              >
                {children}
              </button>
            )}
          </div>
        </CSSTransition>
      </SwitchTransition>

      {/* CSSTransition exige exactamente un nodo hijo; nunca pasar null aquí (provoca React.Children.only). */}
      {showFeedback && feedback ? (
        <div className={`result-banner async-feedback-plain ${feedback.ok === false ? "error" : "ok"}`}>
          <span>{feedback.text}</span>
          <button type="button" className="linkish" onClick={reset}>
            Cerrar
          </button>
        </div>
      ) : null}
    </div>
  );
}
