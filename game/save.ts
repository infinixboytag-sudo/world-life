import { getInitialState } from "./logic";
import { scheduleCloudSave } from "./cloud";
import type { CharacterId, PlayerState } from "./types";

export const SAVE_KEY = "world-life-save-v1";
const CHARACTERS: CharacterId[] = ["amara", "malik", "noah"];

export function saveGame(state: PlayerState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // The game remains playable if storage is unavailable.
  }
  scheduleCloudSave(state);
}

export function loadGame(): PlayerState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PlayerState>;
    if (!parsed.characterId || !CHARACTERS.includes(parsed.characterId) || parsed.version !== 1) return null;
    const initial = getInitialState(parsed.characterId);
    return {
      ...initial,
      ...parsed,
      characterId: parsed.characterId,
      mission: { ...initial.mission, ...parsed.mission },
      career: { ...initial.career, ...parsed.career },
      skills: Array.isArray(parsed.skills) ? parsed.skills : initial.skills,
      relationships: { ...initial.relationships, ...parsed.relationships },
      position: { ...initial.position, ...parsed.position },
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : initial.inventory,
      equipped: Array.isArray(parsed.equipped) ? parsed.equipped : initial.equipped,
      vehicles: Array.isArray(parsed.vehicles) ? parsed.vehicles : initial.vehicles,
      vehicleState: { ...initial.vehicleState, ...parsed.vehicleState },
      stats: { ...initial.stats, ...parsed.stats },
      counters: { ...initial.counters, ...parsed.counters },
      missions: { ...initial.missions, ...parsed.missions },
    } as PlayerState;
  } catch {
    return null;
  }
}

export function clearGame() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(SAVE_KEY);
}
