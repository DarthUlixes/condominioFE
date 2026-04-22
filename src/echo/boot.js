import Echo from "laravel-echo";
import Pusher from "pusher-js";

window.Pusher = Pusher;

let echoInstance = null;

function apiOrigin() {
  const base = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api";
  return base.replace(/\/api\/?$/, "") || "http://localhost:8000";
}

export function getEcho(token) {
  if (!token) {
    return null;
  }
  if (echoInstance) {
    echoInstance.disconnect();
    echoInstance = null;
  }

  const key = import.meta.env.VITE_REVERB_APP_KEY ?? "local";
  const wsHost = import.meta.env.VITE_REVERB_HOST ?? "localhost";
  const wsPort = Number(import.meta.env.VITE_REVERB_PORT ?? 8080);
  const scheme = import.meta.env.VITE_REVERB_SCHEME ?? "http";
  const useTls = scheme === "https";

  echoInstance = new Echo({
    broadcaster: "reverb",
    key,
    wsHost,
    wsPort,
    wssPort: wsPort,
    forceTLS: useTls,
    encrypted: useTls,
    disableStats: true,
    enabledTransports: ["ws", "wss"],
    authEndpoint: `${apiOrigin()}/broadcasting/auth`,
    auth: {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    },
  });

  return echoInstance;
}

export function disconnectEcho() {
  if (echoInstance) {
    echoInstance.disconnect();
    echoInstance = null;
  }
}

export function currentEcho() {
  return echoInstance;
}
