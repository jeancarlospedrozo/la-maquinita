// Identidad anónima del jugador en este navegador (no hay cuentas todavía).
// `lm-player`: UUID que marca "tú" en las clasificaciones y limita los guardados.
// `lm-initials`: últimas iniciales guardadas, para rellenar la pantalla de récord.
// TODO: cuando existan cuentas, las puntuaciones de este id podrán asociarse a la cuenta.

const PLAYER_KEY = "lm-player";
const INITIALS_KEY = "lm-initials";
const INITIALS_RE = /^[A-Z0-9]{3}$/;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Respaldo en memoria si el almacenamiento no está disponible: dura lo que la pestaña. */
let memoryId: string | null = null;

/**
 * Id anónimo del jugador. Lo crea la primera vez. Llamar solo desde efectos o manejadores
 * (usa `crypto.randomUUID`).
 */
export function getPlayerId(): string {
  try {
    const stored = localStorage.getItem(PLAYER_KEY);
    if (stored && UUID_RE.test(stored)) return stored;
    const id = memoryId ?? crypto.randomUUID();
    localStorage.setItem(PLAYER_KEY, id);
    memoryId = id;
    return id;
  } catch {
    memoryId ??= crypto.randomUUID();
    return memoryId;
  }
}

/** Últimas iniciales guardadas en este navegador, o `null`. */
export function getLastInitials(): string | null {
  try {
    const v = localStorage.getItem(INITIALS_KEY);
    return v && INITIALS_RE.test(v) ? v : null;
  } catch {
    return null;
  }
}

export function setLastInitials(value: string) {
  if (!INITIALS_RE.test(value)) return;
  try {
    localStorage.setItem(INITIALS_KEY, value);
  } catch {}
}
