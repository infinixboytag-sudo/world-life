import { MAX_ACTIVE_MISSIONS, MISSIONS, MISSION_BY_ID } from "./data";
import type { ActionResult, MissionDefinition, MissionProgress, PlayerState } from "./types";

// Current value of a mission statistic. Counters are incremented by actions (trips, visits, outings).
export function statValue(state: PlayerState, stat: string) {
  if (stat.startsWith("counter:")) return state.counters[stat.slice("counter:".length)] ?? 0;
  switch (stat) {
    case "shifts": return state.career.shifts;
    case "vehicles": return state.vehicles.length;
    case "rank": return state.career.rank;
    case "job": return state.career.jobId ? 1 : 0;
    default: return 0;
  }
}

// Absolute statistics (job, rank) are compared directly; the others count from the moment the mission started.
const RELATIVE_STATS = (stat: string) => stat.startsWith("counter:") || stat === "shifts" || stat === "vehicles";

export function missionProgress(state: PlayerState, mission: MissionDefinition) {
  const progress = state.missions[mission.id];
  const current = statValue(state, mission.goal.stat);
  if (!RELATIVE_STATS(mission.goal.stat)) return Math.min(current, mission.goal.target);
  return Math.min(Math.max(0, current - (progress?.base ?? 0)), mission.goal.target);
}

// Extra conditions (e.g. talking to Aïcha before delivering) count from the start of the mission.
export function requirementsMet(state: PlayerState, mission: MissionDefinition, progress: MissionProgress | undefined) {
  return (mission.requires ?? []).every((req, i) => {
    const current = statValue(state, req.stat);
    const base = progress?.requireBases?.[i] ?? 0;
    return Math.max(0, current - base) >= req.target;
  });
}

export function requireBasesFor(state: PlayerState, mission: MissionDefinition) {
  return (mission.requires ?? []).map((req) => statValue(state, req.stat));
}

export function activeMissionCount(state: PlayerState) {
  return Object.values(state.missions).filter((progress) => progress.status === "active").length;
}

// Adds counters for the given keys to the state of a successful action.
export function recordCounter(state: PlayerState, keys: string[]): PlayerState {
  const counters = { ...state.counters };
  keys.forEach((key) => { counters[key] = (counters[key] ?? 0) + 1; });
  return { ...state, counters };
}

export function withCounter(result: ActionResult, ...keys: string[]): ActionResult {
  if (!result.ok) return result;
  return { ...result, state: recordCounter(result.state, keys) };
}

// Takes a mission from the board (story missions start on their own).
export function startMission(state: PlayerState, missionId: string): ActionResult {
  const mission = MISSION_BY_ID[missionId];
  if (!mission || mission.kind === "story") return { state, message: "Cette mission n’est pas au tableau.", ok: false };
  const progress = state.missions[missionId];
  if (progress?.status === "active") return { state, message: "Mission déjà en cours.", ok: false };
  if (activeMissionCount(state) >= MAX_ACTIVE_MISSIONS) return { state, message: `Tu as déjà ${MAX_ACTIVE_MISSIONS} missions en cours.`, ok: false };
  return {
    state: {
      ...state,
      missions: {
        ...state.missions,
        [missionId]: { status: "active", base: statValue(state, mission.goal.stat), requireBases: requireBasesFor(state, mission), day: state.day },
      },
    },
    message: `Mission acceptée : ${mission.title}.`,
    ok: true,
  };
}

// Brings the mission list up to date: story steps unlock in order, daily missions expire at the end of the day,
// and completed missions pay their reward. Returns the completed missions for the notification.
export function evaluateMissions(state: PlayerState): { state: PlayerState; completed: MissionDefinition[] } {
  let next: PlayerState = { ...state, missions: { ...state.missions } };
  const completed: MissionDefinition[] = [];
  let previousStoryDone = true;

  MISSIONS.forEach((mission) => {
    let progress = next.missions[mission.id] ?? { status: "available" as const };

    if (mission.kind === "story") {
      if (progress.status === "available" && previousStoryDone) {
        progress = { status: "active", base: statValue(next, mission.goal.stat), requireBases: requireBasesFor(next, mission), day: next.day };
      }
    } else if (progress.day !== undefined && progress.day !== next.day) {
      // A new day: unfinished daily missions expire, finished ones are offered again.
      if (mission.kind === "daily" && progress.status === "active") progress = { status: "failed", day: progress.day };
      else if (mission.kind === "daily" && progress.status !== "available") progress = { status: "available" };
    }

    if (progress.status === "active" && missionProgress({ ...next, missions: { ...next.missions, [mission.id]: progress } }, mission) >= mission.goal.target && requirementsMet(next, mission, progress)) {
      progress = { ...progress, status: "success" };
      next = {
        ...next,
        credits: next.credits + mission.reward.credits,
        xp: next.xp + mission.reward.xp,
        reputation: Math.max(0, Math.min(100, next.reputation + (mission.reward.reputation ?? 0))),
      };
      completed.push(mission);
    }

    next.missions[mission.id] = progress;
    if (mission.kind === "story") previousStoryDone = progress.status === "success";
  });

  return { state: next, completed };
}

// The mission the HUD shows first: the first active story step, else any active mission.
export function featuredMission(state: PlayerState): { mission: MissionDefinition; progress: number } | null {
  const active = MISSIONS.filter((mission) => state.missions[mission.id]?.status === "active");
  const story = active.find((mission) => mission.kind === "story");
  const mission = story ?? active[0];
  if (!mission) return null;
  return { mission, progress: missionProgress(state, mission) };
}
