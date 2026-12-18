// ============================================================================
//  Speicher für Reservierungen
// ============================================================================
//
//  Alle Geräte lesen und schreiben denselben Speicher bei MantleDB
//  (kostenlos, ohne Anmeldung, CORS erlaubt). Jedes Produkt hat dort einen
//  eigenen Eintrag "wunsch-<id>". So können sich zwei Reservierungen nicht
//  gegenseitig überschreiben.
//
//  Damit die Seite eine eigene, frische Ablage nutzt (z. B. wenn du die Liste
//  für das nächste Jahr neu startest), ändere einfach NAMESPACE in eine neue,
//  einmalige Zeichenkette. Alle Reservierungen starten dann leer.
// ============================================================================

const BASE = "https://mantledb.sh/v2";
export const NAMESPACE = "boris-wunschliste-2026-k7m2x9";
export const POLL_MS = 6000;

const TIMEOUT_MS = 9000;

export class StorageError extends Error {
  constructor(message, kind = "server") {
    super(message);
    this.name = "StorageError";
    this.kind = kind; // "offline" = nicht erreichbar, "server" = Fehler vom Speicher
  }
}

function keyFor(id) {
  return "wunsch-" + String(id).toLowerCase().replace(/[^a-z0-9-]/g, "-");
}

async function request(method, key, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${BASE}/${NAMESPACE}/${key}`, {
      method,
      cache: "no-store",
      signal: controller.signal,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return response;
  } catch {
    throw new StorageError("Speicher nicht erreichbar", "offline");
  } finally {
    clearTimeout(timer);
  }
}

function cleanRecord(value) {
  if (!value || typeof value !== "object") return null;
  const by = typeof value.by === "string" ? value.by.slice(0, 24) : "";
  const at = typeof value.at === "number" && Number.isFinite(value.at) ? value.at : 0;
  return { by, at };
}

async function readOne(id) {
  const response = await request("GET", keyFor(id));
  if (response.status === 404) return null;
  if (!response.ok) throw new StorageError(`Speicher antwortet mit Fehler ${response.status}`, "server");
  try {
    return cleanRecord(await response.json());
  } catch {
    throw new StorageError("Speicher liefert ungültige Daten", "server");
  }
}

/** Liest alle Reservierungen. Ergebnis: { [id]: { by, at } | null } */
export async function fetchReservations(ids) {
  const pairs = await Promise.all(
    ids.map(async (id) => [id, await readOne(id)])
  );
  return Object.fromEntries(pairs);
}

/**
 * Reserviert ein Produkt. Gibt { ok: true, reservation } zurück.
 * War jemand anders schneller: { ok: false, takenBy: { by, at } }.
 */
export async function reserve(id, by) {
  const existing = await readOne(id);
  if (existing) return { ok: false, takenBy: existing };

  const record = { by, at: Date.now() };
  const response = await request("POST", keyFor(id), record);
  if (!response.ok) throw new StorageError(`Speicher antwortet mit Fehler ${response.status}`, "server");

  // Gegenprüfen, falls zwei Geräte gleichzeitig getippt haben.
  const saved = await readOne(id);
  if (saved && (saved.by !== record.by || saved.at !== record.at)) {
    return { ok: false, takenBy: saved };
  }
  return { ok: true, reservation: saved ?? record };
}

/** Gibt eine Reservierung frei. */
export async function release(id) {
  const response = await request("DELETE", keyFor(id));
  if (!response.ok && response.status !== 404) {
    throw new StorageError(`Speicher antwortet mit Fehler ${response.status}`, "server");
  }
}
