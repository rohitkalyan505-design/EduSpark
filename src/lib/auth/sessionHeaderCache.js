const HEADER_SESSION_TTL_MS = 30_000;

let cachedSessionData = null;
let cachedAt = 0;
let inflightPromise = null;

export function clearHeaderSessionCache() {
  cachedSessionData = null;
  cachedAt = 0;
  inflightPromise = null;
}

export function readCachedHeaderSession() {
  if (cachedSessionData && Date.now() - cachedAt < HEADER_SESSION_TTL_MS) {
    return cachedSessionData;
  }
  return null;
}

export async function fetchHeaderSession({ force = false } = {}) {
  const now = Date.now();
  if (!force && cachedSessionData && now - cachedAt < HEADER_SESSION_TTL_MS) {
    return cachedSessionData;
  }
  if (inflightPromise && !force) {
    return inflightPromise;
  }
  inflightPromise = fetch("/api/v1/auth/session", { credentials: "same-origin" })
    .then((res) => (res.ok ? res.json() : null))
    .then((payload) => {
      if (payload && (payload.success || payload.ok)) {
        cachedSessionData = payload.data;
        cachedAt = Date.now();
        return cachedSessionData;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => {
      inflightPromise = null;
    });
  return inflightPromise;
}
