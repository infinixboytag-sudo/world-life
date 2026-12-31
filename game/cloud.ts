import type { PlayerState } from "./types";

// Browser-side cloud sync. Each device gets a random sync id (UUID) stored locally.
// The id is the only key to the cloud save, so keep it private: anyone who has it can read the save.
export const SYNC_ID_KEY = "world-life-sync-id";
const PUSH_DELAY_MS = 1500;

let pushTimer: number | null = null;
let pending: PlayerState | null = null;

export function getSyncId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    let id = window.localStorage.getItem(SYNC_ID_KEY);
    if (!id) {
      id = window.crypto.randomUUID();
      window.localStorage.setItem(SYNC_ID_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

async function send(state: PlayerState) {
  const id = getSyncId();
  if (!id) return;
  await fetch("/api/save", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, state }),
    keepalive: true, // lets the request finish when the page is being closed
  });
}

// Debounced: many small actions in a row produce one request.
export function scheduleCloudSave(state: PlayerState) {
  if (typeof window === "undefined") return;
  pending = state;
  if (pushTimer !== null) window.clearTimeout(pushTimer);
  pushTimer = window.setTimeout(() => {
    pushTimer = null;
    const toSend = pending;
    pending = null;
    if (toSend) send(toSend).catch(() => undefined); // offline: the local save still holds the progress
  }, PUSH_DELAY_MS);
}

// Fetches the cloud save for a sync id (used to restore on a new device).
export async function fetchCloudSave(id: string): Promise<PlayerState | null> {
  const response = await fetch(`/api/save?id=${encodeURIComponent(id)}`, { cache: "no-store" });
  if (response.status === 404) return null; // no save under this code
  if (!response.ok) throw new Error(`Cloud save unavailable (${response.status})`);
  const body = (await response.json()) as { state?: PlayerState };
  return body.state ?? null;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidSyncId(code: string): boolean {
  return UUID_PATTERN.test(code.trim());
}

// Adopts a sync code (typed on a new device) so later saves go to the same cloud record.
export function setSyncId(id: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SYNC_ID_KEY, id.trim());
}
