import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import { currentEcho } from "../echo/boot";
import { useAuth } from "../auth/AuthContext";

function BellIcon() {
  return (
    <svg className="notif-bell-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6V11c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"
      />
    </svg>
  );
}

function isUnread(n) {
  return n.read_at == null || n.read_at === "";
}

async function loadNotifications() {
  const { data } = await api.get("/notifications");
  return data;
}

/** Misma API que al cargar; no cambia reglas del backend ni del WebSocket. */
/** Polling de respaldo si el WebSocket falla. */
const NOTIF_LIST_POLL_MS = 20_000;

export function NotificationBell() {
  const { user, echoRevision } = useAuth();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [pulse, setPulse] = useState(false);
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const prevUnreadRef = useRef(0);

  const unread = useMemo(() => items.filter(isUnread).length, [items]);

  useEffect(() => {
    const prev = prevUnreadRef.current;
    prevUnreadRef.current = unread;
    if (unread > prev) {
      setPulse(true);
      const t = window.setTimeout(() => setPulse(false), 900);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [unread]);

  const syncList = useCallback(async () => {
    if (!token || !user?.id) {
      return;
    }
    try {
      const data = await loadNotifications();
      setItems(data);
    } catch {
      /* ignore */
    }
  }, [token, user?.id]);

  useEffect(() => {
    void syncList();
  }, [syncList]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    void syncList();
  }, [open, syncList]);

  useEffect(() => {
    if (!token || !user?.id) {
      return undefined;
    }
    const id = window.setInterval(() => {
      void syncList();
    }, NOTIF_LIST_POLL_MS);
    return () => window.clearInterval(id);
  }, [token, user?.id, syncList]);

  useEffect(() => {
    if (!token || !user?.id) {
      return undefined;
    }
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void syncList();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [token, user?.id, syncList]);

  useEffect(() => {
    if (!token || !user?.id) {
      return undefined;
    }

    let cancelled = false;
    let detach = null;
    let intervalId = null;
    let attempts = 0;

    const attach = () => {
      const echo = currentEcho();
      if (!echo || cancelled) {
        return false;
      }
      const channel = echo.private(`user.${user.id}`);
      const handler = (payload) => {
        setItems((prev) => {
          if (prev.some((x) => x.id === payload.id)) {
            return prev;
          }
          return [
            {
              id: payload.id,
              type: payload.type,
              title: payload.title,
              body: payload.body,
              link: payload.link,
              read_at: null,
              created_at: payload.created_at,
            },
            ...prev,
          ];
        });
      };
      channel.listen(".CondoNotificationCreated", handler);
      detach = () => {
        channel.stopListening(".CondoNotificationCreated", handler);
      };
      return true;
    };

    if (attach()) {
      return () => {
        cancelled = true;
        detach?.();
      };
    }

    intervalId = window.setInterval(() => {
      if (cancelled || attempts++ > 50) {
        if (intervalId) {
          window.clearInterval(intervalId);
        }
        return;
      }
      if (attach()) {
        window.clearInterval(intervalId);
      }
    }, 60);

    return () => {
      cancelled = true;
      if (intervalId) {
        window.clearInterval(intervalId);
      }
      detach?.();
    };
  }, [token, user?.id, echoRevision]);

  const openRow = async (n) => {
    setOpen(false);
    try {
      if (isUnread(n)) {
        const { data } = await api.patch(`/notifications/${n.id}/read`);
        setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read_at: data.read_at } : x)));
      }
    } catch {
      /* ignore */
    }
    navigate(`/app/notifications/${n.id}`);
  };

  return (
    <div className="notif-bell-wrap">
      <span className="sr-only" aria-live="polite">
        {unread > 0 ? `${unread} notificaciones sin leer` : "Sin notificaciones nuevas"}
      </span>
      <button
        type="button"
        className={`notif-bell-btn${unread > 0 ? " notif-bell-active" : ""}${pulse ? " notif-bell-pulse" : ""}`}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        title={unread > 0 ? `${unread} sin leer` : "Notificaciones"}
      >
        <BellIcon />
        {unread > 0 && (
          <span className={`notif-badge${pulse ? " notif-badge--bump" : ""}`}>{unread}</span>
        )}
      </button>
      {open && (
        <div className="notif-dropdown">
          <div className="notif-dropdown-head">Notificaciones</div>
          {items.length === 0 && <div className="muted pad">Sin notificaciones</div>}
          {items.map((n) => (
            <button
              key={n.id}
              type="button"
              className={`notif-row${isUnread(n) ? " notif-unread" : " notif-read"}`}
              onClick={() => void openRow(n)}
            >
              <span className="notif-type">{n.type}</span>
              <span className="notif-title">{n.title}</span>
              <span className="notif-read-label">{isUnread(n) ? "Sin leer" : "Leída"}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
