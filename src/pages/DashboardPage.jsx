import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import { AsyncActionButton } from "../components/AsyncActionButton";
import { CollapsibleDataTable } from "../components/CollapsibleDataTable";
import { NotificationBell } from "../components/NotificationBell";
import { useAuth } from "../auth/AuthContext";
import { ChatPanel } from "./ChatPanel";
import { PollPanel } from "./PollPanel";

export function DashboardPage() {
  const { user, logout, clearSession } = useAuth();
  const navigate = useNavigate();
  const [activeModule, setActiveModule] = useState("inicio");

  const moduleNav = useMemo(() => {
    const items = [
      { id: "inicio", label: "Chat y encuesta" },
      { id: "notificaciones-demo", label: "Notificaciones (demo)" },
    ];
    if (user?.role === "admin") {
      items.push(
        { id: "admin-asambleas", label: "Asambleas" },
        { id: "admin-multas", label: "Multas" },
        { id: "admin-mantenimiento", label: "Mantenimiento" },
        { id: "admin-encuestas", label: "Encuestas" },
      );
    }
    items.push({ id: "cuenta", label: "Contraseña" });
    return items;
  }, [user?.role]);

  useEffect(() => {
    const allowed = new Set(moduleNav.map((m) => m.id));
    if (!allowed.has(activeModule)) {
      setActiveModule("inicio");
    }
  }, [moduleNav, activeModule]);

  const renderModuleContent = () => {
    switch (activeModule) {
      case "inicio":
        return (
          <div className="grid-two">
            <ChatPanel />
            <PollPanel />
          </div>
        );
      case "notificaciones-demo":
        return (
          <section className="panel">
            <h3>Notificación de prueba (WebSocket)</h3>
            <p className="muted small">
              Crea una notificación solo para tu usuario (demo). Las reglas reales (chat, multa, asamblea, cuota) se
              generan desde los módulos de administración cuando corresponda.
            </p>
            <div className="row gap wrap">
              {["mensaje", "multa", "asamblea", "pago_atrasado"].map((t) => (
                <AsyncActionButton
                  key={t}
                  className="ghost small-btn"
                  onClick={async () => {
                    const { data } = await api.post("/notifications/demo", { type: t });
                    return { message: data.title ?? "Notificación creada." };
                  }}
                >
                  Demo: {t}
                </AsyncActionButton>
              ))}
            </div>
          </section>
        );
      case "admin-asambleas":
        return user?.role === "admin" ? (
          <section className="panel">
            <h3>Eventos / asambleas (admin)</h3>
            <p className="muted small">Al guardar se notifica a los demás usuarios (tipo asamblea).</p>
            <AdminAssemblyForm />
          </section>
        ) : null;
      case "admin-multas":
        return user?.role === "admin" ? (
          <section className="panel">
            <h3>Multas por departamento (admin)</h3>
            <p className="muted small">Notifica a todos los usuarios de ese departamento.</p>
            <AdminFineSection />
          </section>
        ) : null;
      case "admin-mantenimiento":
        return user?.role === "admin" ? (
          <section className="panel">
            <h3>Mantenimiento mensual (admin)</h3>
            <p className="muted small">
              Si la cuota es de un mes anterior y queda sin pagar, se marca moroso al departamento y se notifica.
            </p>
            <AdminMaintenanceSection />
          </section>
        ) : null;
      case "admin-encuestas":
        return user?.role === "admin" ? (
          <section className="panel">
            <h3>Nueva encuesta (admin)</h3>
            <p className="muted small">Opcional: vincular la encuesta a un evento ya creado (R06).</p>
            <AdminPollSection />
          </section>
        ) : null;
      case "cuenta":
        return (
          <section className="panel">
            <h3>Cambiar contraseña</h3>
            <p className="muted small">Al cambiarla se cerrarán todas las sesiones en todos los dispositivos.</p>
            <PasswordChangeForm />
          </section>
        );
      default:
        return null;
    }
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1>Condominio</h1>
          <p className="muted small">
            {user?.name} · rol: <strong>{user?.role}</strong>
          </p>
        </div>
        <div className="header-actions">
          <NotificationBell />
          {user?.role === "admin" && (
            <AsyncActionButton
              className="ghost small-btn"
              onClick={async () => {
                await api.post("/auth/logout-all");
                clearSession();
                navigate("/login", { replace: true });
                return { message: "Sesiones cerradas en todos los dispositivos." };
              }}
            >
              Cerrar todas las sesiones
            </AsyncActionButton>
          )}
          <button type="button" className="btn ghost" onClick={() => logout()}>
            Salir (este dispositivo)
          </button>
        </div>
      </header>

      <div className="dashboard-layout">
        <div className="dashboard-main">{renderModuleContent()}</div>
        <nav className="dashboard-module-nav" aria-label="Módulos del panel">
          <p className="module-nav-label">Módulos</p>
          {moduleNav.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`btn module-nav-btn${activeModule === m.id ? " module-nav-btn--active" : ""}`}
              onClick={() => setActiveModule(m.id)}
            >
              {m.label}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}

function AdminPollSection() {
  const [title, setTitle] = useState("");
  const [opt1, setOpt1] = useState("Sí");
  const [opt2, setOpt2] = useState("No");
  const [events, setEvents] = useState([]);
  const [assemblyEventId, setAssemblyEventId] = useState("");
  const [polls, setPolls] = useState([]);
  const [editingPollId, setEditingPollId] = useState(null);

  const reloadPolls = async () => {
    try {
      const { data } = await api.get("/polls");
      setPolls(Array.isArray(data) ? data : []);
    } catch {
      setPolls([]);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/assembly-events");
        setEvents(Array.isArray(data) ? data : []);
      } catch {
        setEvents([]);
      }
    })();
    void reloadPolls();
  }, []);

  const cancelPollEdit = () => {
    setEditingPollId(null);
    setTitle("");
    setOpt1("Sí");
    setOpt2("No");
    setAssemblyEventId("");
  };

  const startPollEdit = (p) => {
    setEditingPollId(p.id);
    setTitle(p.title ?? "");
    const opts = p.options ?? [];
    setOpt1(opts[0]?.label ?? "Sí");
    setOpt2(opts[1]?.label ?? "No");
    setAssemblyEventId(p.assembly_event_id ? String(p.assembly_event_id) : "");
  };

  return (
    <div className="admin-poll">
      <p className="muted small">
        Publicar activa la encuesta y emite por WebSocket como antes. Si editas las <strong>opciones</strong>, se
        reinician los votos de esa encuesta.
      </p>
      <label>
        Título
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Pregunta" />
      </label>
      <label>
        Opción 1
        <input value={opt1} onChange={(e) => setOpt1(e.target.value)} />
      </label>
      <label>
        Opción 2
        <input value={opt2} onChange={(e) => setOpt2(e.target.value)} />
      </label>
      <label>
        Evento vinculado (opcional)
        <select value={assemblyEventId} onChange={(e) => setAssemblyEventId(e.target.value)}>
          <option value="">— Sin evento —</option>
          {events.map((ev) => (
            <option key={ev.id} value={String(ev.id)}>
              {ev.title} ({ev.starts_at?.slice?.(0, 10) ?? ""})
            </option>
          ))}
        </select>
      </label>
      <div className="row gap wrap">
        <AsyncActionButton
          onClick={async () => {
            const opts = [opt1, opt2].filter(Boolean);
            if (opts.length < 2) {
              return { message: "Indica al menos dos opciones." };
            }
            const payload = {
              title,
              options: opts,
              assembly_event_id: assemblyEventId ? Number(assemblyEventId) : null,
            };
            if (editingPollId) {
              await api.patch(`/polls/${editingPollId}`, payload);
              cancelPollEdit();
              await reloadPolls();
              return { message: "Encuesta actualizada." };
            }
            const { data } = await api.post("/polls", payload);
            setTitle("");
            setOpt1("Sí");
            setOpt2("No");
            setAssemblyEventId("");
            await reloadPolls();
            return { message: data?.title ? `Encuesta «${data.title}» publicada.` : "Encuesta publicada." };
          }}
        >
          {editingPollId ? "Guardar encuesta" : "Publicar encuesta"}
        </AsyncActionButton>
        {editingPollId != null && (
          <button type="button" className="btn ghost" onClick={cancelPollEdit}>
            Cancelar edición
          </button>
        )}
      </div>

      <h4 className="small-heading">Encuestas (admin)</h4>
      <CollapsibleDataTable
        rows={polls}
        emptyText="Ninguna encuesta en el historial."
        columns={[
          { label: "ID", render: (r) => r.id },
          {
            label: "Título",
            render: (r) => (
              <span className="cell-clip">
                {(r.title ?? "").slice(0, 44)}
                {(r.title ?? "").length > 44 ? "…" : ""}
              </span>
            ),
          },
          { label: "Activa", render: (r) => (r.is_active ? "Sí" : "No") },
          { label: "Votos", render: (r) => r.total_votes ?? 0 },
          {
            label: "Opciones",
            render: (r) => (
              <span className="cell-clip muted small">
                {(r.options_preview ?? "").slice(0, 40)}
                {(r.options_preview ?? "").length > 40 ? "…" : ""}
              </span>
            ),
          },
          {
            label: "Acciones",
            render: (r) => (
              <span className="table-actions">
                <AsyncActionButton
                  className="ghost small-btn"
                  onClick={async () => {
                    startPollEdit(r);
                    return { message: "Modo edición de encuesta." };
                  }}
                >
                  Editar
                </AsyncActionButton>
                {!r.is_active ? (
                  <AsyncActionButton
                    className="ghost small-btn"
                    onClick={async () => {
                      await api.patch(`/polls/${r.id}`, { is_active: true });
                      await reloadPolls();
                      return { message: "Encuesta activada (las demás se desactivan)." };
                    }}
                  >
                    Activar
                  </AsyncActionButton>
                ) : null}
                <AsyncActionButton
                  className="ghost small-btn"
                  onClick={async () => {
                    await api.delete(`/polls/${r.id}`);
                    if (editingPollId === r.id) {
                      cancelPollEdit();
                    }
                    await reloadPolls();
                    return { message: "Encuesta eliminada." };
                  }}
                >
                  Eliminar
                </AsyncActionButton>
              </span>
            ),
          },
        ]}
      />
    </div>
  );
}

function AdminAssemblyForm() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [events, setEvents] = useState([]);

  const reload = async () => {
    try {
      const { data } = await api.get("/assembly-events");
      setEvents(Array.isArray(data) ? data : []);
    } catch {
      setEvents([]);
    }
  };

  useEffect(() => {
    void reload();
  }, []);

  return (
    <div className="admin-poll">
      <label>
        Título del evento
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Asamblea general" />
      </label>
      <label>
        Descripción
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
      </label>
      <label>
        Fecha y hora
        <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
      </label>
      <AsyncActionButton
        onClick={async () => {
          const { data } = await api.post("/assembly-events", {
            title,
            description: description || null,
            starts_at: startsAt,
          });
          await reload();
          setTitle("");
          setDescription("");
          setStartsAt("");
          return { message: data?.title ? `Evento «${data.title}» creado y notificaciones enviadas.` : "Evento creado." };
        }}
      >
        Crear evento y notificar
      </AsyncActionButton>

      <h4 className="small-heading">Eventos / asambleas</h4>
      <CollapsibleDataTable
        rows={events}
        emptyText="Ningún evento registrado."
        columns={[
          { label: "ID", render: (r) => r.id },
          {
            label: "Título",
            render: (r) => (
              <span className="cell-clip">
                {(r.title ?? "").slice(0, 40)}
                {(r.title ?? "").length > 40 ? "…" : ""}
              </span>
            ),
          },
          {
            label: "Fecha",
            render: (r) => (r.starts_at ? String(r.starts_at).replace("T", " ").slice(0, 16) : "—"),
          },
          {
            label: "Descripción",
            render: (r) => (
              <span className="cell-clip muted small">
                {(r.description ?? "").slice(0, 48)}
                {(r.description ?? "").length > 48 ? "…" : ""}
              </span>
            ),
          },
        ]}
      />
    </div>
  );
}

function AdminFineSection() {
  const [departments, setDepartments] = useState([]);
  const [fines, setFines] = useState([]);
  const [departmentId, setDepartmentId] = useState("");
  const [reason, setReason] = useState("");
  const [amount, setAmount] = useState("");
  const [editingId, setEditingId] = useState(null);

  const reloadFines = async () => {
    try {
      const { data } = await api.get("/fines");
      setFines(Array.isArray(data) ? data : []);
    } catch {
      setFines([]);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/departments");
        setDepartments(Array.isArray(data) ? data : []);
      } catch {
        setDepartments([]);
      }
    })();
    void reloadFines();
  }, []);

  const startEdit = (f) => {
    setEditingId(f.id);
    setDepartmentId(String(f.department_id));
    setReason(f.reason ?? "");
    setAmount(f.amount != null ? String(f.amount) : "");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDepartmentId("");
    setReason("");
    setAmount("");
  };

  return (
    <div className="admin-poll">
      <label>
        Departamento
        <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
          <option value="">— Elegir —</option>
          {departments.map((d) => (
            <option key={d.id} value={String(d.id)}>
              {d.code} — {d.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Motivo
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} />
      </label>
      <label>
        Monto (opcional)
        <input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" min="0" step="0.01" />
      </label>
      <div className="row gap wrap">
        <AsyncActionButton
          onClick={async () => {
            if (!departmentId) {
              return { message: "Elige un departamento." };
            }
            if (editingId) {
              await api.patch(`/fines/${editingId}`, {
                department_id: Number(departmentId),
                reason,
                amount: amount === "" ? null : Number(amount),
              });
              cancelEdit();
              await reloadFines();
              return { message: "Multa actualizada." };
            }
            const payload = {
              department_id: Number(departmentId),
              reason,
            };
            if (amount !== "") {
              payload.amount = Number(amount);
            }
            await api.post("/fines", payload);
            setReason("");
            setAmount("");
            await reloadFines();
            return { message: "Multa registrada y notificaciones enviadas al departamento." };
          }}
        >
          {editingId ? "Guardar cambios" : "Registrar multa"}
        </AsyncActionButton>
        {editingId != null && (
          <button type="button" className="btn ghost" onClick={cancelEdit}>
            Cancelar edición
          </button>
        )}
      </div>

      <h4 className="small-heading">Multas recientes</h4>
      <CollapsibleDataTable
        rows={fines}
        emptyText="Ninguna multa registrada."
        columns={[
          { label: "ID", render: (r) => r.id },
          { label: "Depto", render: (r) => r.department?.code ?? "—" },
          { label: "Monto", render: (r) => (r.amount != null ? `$${r.amount}` : "—") },
          {
            label: "Motivo",
            render: (r) => (
              <span className="cell-clip">
                {(r.reason ?? "").slice(0, 72)}
                {(r.reason ?? "").length > 72 ? "…" : ""}
              </span>
            ),
          },
          {
            label: "Acciones",
            render: (r) => (
              <span className="table-actions">
                <AsyncActionButton
                  className="ghost small-btn"
                  onClick={async () => {
                    startEdit(r);
                    return { message: "Modo edición: ajusta los campos y pulsa «Guardar cambios»." };
                  }}
                >
                  Editar
                </AsyncActionButton>
                <AsyncActionButton
                  className="ghost small-btn"
                  onClick={async () => {
                    await api.delete(`/fines/${r.id}`);
                    if (editingId === r.id) {
                      cancelEdit();
                    }
                    await reloadFines();
                    return { message: "Multa eliminada." };
                  }}
                >
                  Eliminar
                </AsyncActionButton>
              </span>
            ),
          },
        ]}
      />
    </div>
  );
}

function AdminMaintenanceSection() {
  const [departments, setDepartments] = useState([]);
  const [departmentId, setDepartmentId] = useState("");
  const [periodMonth, setPeriodMonth] = useState("");
  const [amount, setAmount] = useState("");
  const [charges, setCharges] = useState([]);
  const [editingChargeId, setEditingChargeId] = useState(null);
  const [markPaid, setMarkPaid] = useState(false);

  const reloadCharges = async () => {
    try {
      const { data } = await api.get("/maintenance-charges");
      setCharges(Array.isArray(data) ? data : []);
    } catch {
      setCharges([]);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/departments");
        setDepartments(Array.isArray(data) ? data : []);
      } catch {
        setDepartments([]);
      }
    })();
    void reloadCharges();
  }, []);

  const startEditCharge = (c) => {
    setEditingChargeId(c.id);
    setDepartmentId(String(c.department_id));
    setPeriodMonth(c.period?.slice(0, 7) ?? "");
    setAmount(c.amount != null ? String(c.amount) : "");
    setMarkPaid(!!c.paid_at);
  };

  const cancelEditCharge = () => {
    setEditingChargeId(null);
    setDepartmentId("");
    setPeriodMonth("");
    setAmount("");
    setMarkPaid(false);
  };

  return (
    <div className="admin-poll">
      <label>
        Departamento
        <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
          <option value="">— Elegir —</option>
          {departments.map((d) => (
            <option key={d.id} value={String(d.id)}>
              {d.code} — {d.name}
              {d.is_delinquent ? " (moroso)" : ""}
            </option>
          ))}
        </select>
      </label>
      <label>
        Mes de la cuota
        <input type="month" value={periodMonth} onChange={(e) => setPeriodMonth(e.target.value)} />
      </label>
      <label>
        Monto
        <input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" min="0" step="0.01" />
      </label>
      {editingChargeId != null && (
        <label className="row gap">
          <input type="checkbox" checked={markPaid} onChange={(e) => setMarkPaid(e.target.checked)} />
          Pagada
        </label>
      )}
      <div className="row gap wrap">
        <AsyncActionButton
          onClick={async () => {
            if (!departmentId || !periodMonth || amount === "") {
              return { message: "Completa departamento, mes y monto." };
            }
            const period = `${periodMonth}-01`;
            if (editingChargeId) {
              await api.patch(`/maintenance-charges/${editingChargeId}`, {
                department_id: Number(departmentId),
                period,
                amount: Number(amount),
                paid_at: markPaid ? new Date().toISOString() : null,
              });
              cancelEditCharge();
              await reloadCharges();
              return { message: "Cuota actualizada." };
            }
            const { data } = await api.post("/maintenance-charges", {
              department_id: Number(departmentId),
              period,
              amount: Number(amount),
            });
            await reloadCharges();
            const n = data?.notified_users ?? 0;
            if (n === 0) {
              return {
                message:
                  "Cuota registrada. No se enviaron notificaciones (mes futuro, ya pagada, o ese departamento no tiene usuarios asignados).",
              };
            }
            return { message: `Cuota registrada. Notificaciones enviadas a ${n} usuario(s) del departamento.` };
          }}
        >
          {editingChargeId ? "Guardar cuota" : "Registrar cuota"}
        </AsyncActionButton>
        {editingChargeId != null && (
          <button type="button" className="btn ghost" onClick={cancelEditCharge}>
            Cancelar edición
          </button>
        )}
      </div>

      <h4 className="small-heading">Últimas cuotas</h4>
      <CollapsibleDataTable
        rows={charges}
        emptyText="Ninguna cuota registrada."
        columns={[
          { label: "ID", render: (r) => r.id },
          { label: "Depto", render: (r) => r.department?.code ?? "—" },
          { label: "Mes", render: (r) => r.period?.slice?.(0, 7) ?? "—" },
          { label: "Monto", render: (r) => `$${r.amount}` },
          {
            label: "Estado",
            render: (r) => (
              <span>
                {r.paid_at ? "Pagada" : "Pendiente"}
                {r.department?.is_delinquent ? " · moroso" : ""}
              </span>
            ),
          },
          {
            label: "Acciones",
            render: (r) => (
              <span className="table-actions">
                <AsyncActionButton
                  className="ghost small-btn"
                  onClick={async () => {
                    startEditCharge(r);
                    return { message: "Modo edición: ajusta los campos y pulsa «Guardar cuota»." };
                  }}
                >
                  Editar
                </AsyncActionButton>
                {!r.paid_at ? (
                  <AsyncActionButton
                    className="ghost small-btn"
                    onClick={async () => {
                      await api.patch(`/maintenance-charges/${r.id}`, {
                        paid_at: new Date().toISOString(),
                      });
                      await reloadCharges();
                      return { message: "Marcada como pagada." };
                    }}
                  >
                    Marcar pagada
                  </AsyncActionButton>
                ) : null}
                <AsyncActionButton
                  className="ghost small-btn"
                  onClick={async () => {
                    await api.delete(`/maintenance-charges/${r.id}`);
                    if (editingChargeId === r.id) {
                      cancelEditCharge();
                    }
                    await reloadCharges();
                    return { message: "Cuota eliminada." };
                  }}
                >
                  Eliminar
                </AsyncActionButton>
              </span>
            ),
          },
        ]}
      />
    </div>
  );
}

function PasswordChangeForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const navigate = useNavigate();
  const { clearSession } = useAuth();

  return (
    <div className="password-form">
      <label>
        Contraseña actual
        <input
          type="password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          autoComplete="current-password"
        />
      </label>
      <label>
        Nueva contraseña
        <input
          type="password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          autoComplete="new-password"
        />
      </label>
      <label>
        Confirmar
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
        />
      </label>
      <AsyncActionButton
        onClick={async () => {
          await api.put("/auth/password", {
            current_password: current,
            password: next,
            password_confirmation: confirm,
          });
          clearSession();
          navigate("/login", { replace: true });
          return { message: "Contraseña actualizada. Inicia sesión de nuevo." };
        }}
      >
        Actualizar contraseña
      </AsyncActionButton>
    </div>
  );
}
