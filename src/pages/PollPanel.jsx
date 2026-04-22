import { useEffect, useState } from "react";
import api from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { currentEcho } from "../echo/boot";

export function PollPanel() {
  const { user, echoRevision } = useAuth();
  const [poll, setPoll] = useState(null);
  const [voteMsg, setVoteMsg] = useState(null);
  const [voting, setVoting] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get("/polls/active");
      setPoll(data);
    } catch {
      setPoll(null);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!user) {
      return undefined;
    }
    const echo = currentEcho();
    if (!echo) {
      return undefined;
    }
    const ch = echo.channel("live-polls");
    const handler = (e) => {
      if (e.cleared) {
        setPoll(null);
        void load();
        return;
      }
      setPoll({
        id: e.poll_id,
        title: e.title,
        is_active: true,
        options: (e.options ?? []).map((o) => ({
          id: o.id,
          label: o.label,
          votes_count: o.votes_count,
        })),
      });
    };
    ch.listen(".LivePollUpdated", handler);
    return () => {
      ch.stopListening(".LivePollUpdated", handler);
    };
  }, [user?.id, echoRevision]);

  const vote = async (optionId) => {
    if (!poll || voting) {
      return;
    }
    setVoting(true);
    setVoteMsg(null);
    try {
      const { data } = await api.post(`/polls/${poll.id}/vote`, {
        live_poll_option_id: optionId,
      });
      setPoll(data);
      setVoteMsg({ ok: true, text: "Voto registrado." });
    } catch (err) {
      setVoteMsg({
        ok: false,
        text: err?.response?.data?.message ?? "No se pudo votar.",
      });
    } finally {
      setVoting(false);
    }
  };

  if (!poll) {
    return (
      <section className="panel">
        <h2>Encuesta en vivo</h2>
        <p className="muted">No hay encuesta activa.</p>
      </section>
    );
  }

  return (
    <section className="panel poll-panel">
      <h2>Encuesta en vivo</h2>
      <p className="poll-title">{poll.title}</p>
      {poll.assembly_event && (
        <p className="muted small">
          Evento: <strong>{poll.assembly_event.title}</strong>
          {poll.assembly_event.starts_at ? ` · ${poll.assembly_event.starts_at.slice(0, 10)}` : ""}
        </p>
      )}
      <div className="poll-options">
        {poll.options.map((o) => (
          <button
            key={o.id}
            type="button"
            className="poll-option-btn"
            disabled={voting}
            onClick={() => vote(o.id)}
          >
            <span>{o.label}</span>
            <span className="poll-count">{o.votes_count}</span>
          </button>
        ))}
      </div>
      {voteMsg && (
        <div className={`result-banner ${voteMsg.ok === false ? "error" : "ok"}`}>{voteMsg.text}</div>
      )}
    </section>
  );
}
