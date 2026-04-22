/**
 * Texto legible a partir de respuestas Axios / validación Laravel (422).
 * Siempre devuelve un string (seguro para mostrar en UI).
 */
const AXIOS_MSG_ES = [
  [/^Request failed with status code (\d+)$/i, (_, code) => `La petición falló (código ${code}).`],
  [/^Network Error$/i, () => "Error de red. Comprueba tu conexión o que el servidor esté en marcha."],
  [/^timeout of \d+ms exceeded$/i, () => "Tiempo de espera agotado. Intenta de nuevo."],
];

function translateAxiosMessage(msg) {
  const m = String(msg ?? "").trim();
  if (!m) {
    return null;
  }
  for (const [re, fn] of AXIOS_MSG_ES) {
    const match = m.match(re);
    if (match) {
      return fn(...match);
    }
  }
  return m;
}

export function formatApiError(err) {
  const d = err?.response?.data;
  if (!d || typeof d !== "object") {
    const translated = translateAxiosMessage(err?.message);
    if (translated) {
      return translated;
    }
    return "No se pudo conectar con el servidor. Revisa la red o que la API esté en marcha.";
  }

  const generic = "Los datos enviados no son válidos.";

  if (d.errors && typeof d.errors === "object" && !Array.isArray(d.errors)) {
    const parts = [];
    for (const v of Object.values(d.errors)) {
      if (Array.isArray(v)) {
        for (const msg of v) {
          if (typeof msg === "string" && msg.trim()) {
            parts.push(msg.trim());
          }
        }
      } else if (typeof v === "string" && v.trim()) {
        parts.push(v.trim());
      }
    }
    if (parts.length) {
      return parts.join(" ");
    }
  }

  if (typeof d.message === "string" && d.message.trim()) {
    const m = d.message.trim();
    if (m === "The given data was invalid." || m === "Los datos dados no son válidos.") {
      return generic;
    }
    return m;
  }

  return generic;
}
