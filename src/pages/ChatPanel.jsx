import { useEffect, useState } from "react";
import api from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { currentEcho } from "../echo/boot";

export function ChatPanel() {
  const { user, echoRevision } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/chat/messages");
        setMessages(data);
      } catch {
        /* ignore */
      }
    })();
  }, []);

  useEffect(() => {
    if (!user) {
      return undefined;
    }
    const echo = currentEcho();
    if (!echo) {
      return undefined;
    }
    const ch = echo.channel("condominio-chat");
    const handler = (e) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === e.id)) {
          return prev;
        }
        return [
          ...prev,
          {
            id: e.id,
            body: e.body,
            user: { name: e.userName },
            department: { code: e.departmentCode, name: e.departmentName },
          },
        ];
      });
    };
    ch.listen(".MessageSent", handler);
    return () => {
      ch.stopListening(".MessageSent", handler);
    };
  }, [user?.id, echoRevision]);

  const send = async () => {
    if (!text.trim() || sending) {
      return;
    }
    setSending(true);
    try {
      const { data } = await api.post("/chat/messages", { body: text });
      setMessages((prev) => {
        if (prev.some((m) => m.id === data.id)) {
          return prev;
        }
        return [...prev, data];
      });
      setText("");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="panel chat-panel">
      <h2>Chat entre departamentos</h2>
      <div className="chat-thread">
        {messages.map((m) => (
          <div key={m.id} className="chat-bubble">
            <div className="chat-meta">
              <strong>{m.user?.name}</strong> · {m.department?.code}
            </div>
            <div>{m.body}</div>
          </div>
        ))}
      </div>
      <div className="chat-input-row">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Escribe un mensaje…"
          onKeyDown={(e) => e.key === "Enter" && send()}
        />
        <button type="button" className="btn primary" disabled={sending} onClick={send}>
          {sending ? "…" : "Enviar"}
        </button>
      </div>
    </section>
  );
}
