import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/client";

const typeLabels = {
  mensaje: "Mensaje",
  multa: "Multa",
  asamblea: "Asamblea",
  pago_atrasado: "Pago atrasado",
};

export function NotificationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get(`/notifications/${id}`);
        setItem(data);
        await api.patch(`/notifications/${id}/read`);
      } catch (e) {
        setError(e?.response?.status === 404 ? "No encontrada." : "Error al cargar.");
      }
    })();
  }, [id]);

  if (error) {
    return (
      <div className="auth-card">
        <p>{error}</p>
        <Link to="/app">Volver</Link>
      </div>
    );
  }

  if (!item) {
    return <div className="centered muted">Cargando…</div>;
  }

  return (
    <div className="auth-card detail-card">
      <p className="tag">{typeLabels[item.type] ?? item.type}</p>
      <h1>{item.title}</h1>
      {item.body && <p>{item.body}</p>}
      {item.link && (
        <p>
          <button type="button" className="btn primary" onClick={() => navigate(item.link)}>
            Ir al detalle relacionado
          </button>
        </p>
      )}
      <p>
        <Link to="/app">← Volver al panel</Link>
      </p>
    </div>
  );
}
