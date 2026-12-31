import { BUS, BUS_STOPS, BUS_STOP_BY_ID, CHARACTER_BY_ID, DISTRICT_SCENES, FUEL_PRICE, ITEM_BY_ID, LOCATIONS, MAX_SKILL_LEVEL, MISSION_REWARD, MISSION_XP, REPAIR_PRICE, START_POSITION, VEHICLE_BY_ID } from "./data";
import type { ActionResult, CharacterId, CrashKind, DriveStat, EncounterChoice, PlayerState, VehicleCondition } from "./types";

export const clamp = (value: number, min = 0, max = 100) => Math.max(min, Math.min(max, value));
export const levelFromXp = (xp: number) => Math.floor(xp / 100) + 1;
export const formatCredits = (credits: number) => `${new Intl.NumberFormat("fr-FR").format(credits)} cr`;
export const formatTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export function advanceTime(state: PlayerState, amount: number) {
  const total = state.minutes + amount;
  return {
    minutes: total % (24 * 60),
    day: state.day + Math.floor(total / (24 * 60)),
  };
}

export function getInitialState(characterId: CharacterId): PlayerState {
  return {
    version: 1,
    characterId,
    credits: 25000,
    energy: 85,
    mood: 70,
    reputation: 20,
    xp: 0,
    day: 1,
    minutes: 9 * 60,
    inventory: ["tshirt-base"],
    equipped: ["tshirt-base"],
    vehicles: [],
    vehicle: null,
    vehicleState: {},
    stats: { driving: 0, defense: 0 },
    counters: {},
    missions: {},
    mission: { status: "available", completedCount: 0 },
    career: { jobId: null, rank: 1, shifts: 0, performance: 50, lates: 0 },
    skills: [],
    relationships: { kevin: 10, lea: 5, aicha: 15 },
    position: { ...START_POSITION },
  };
}

export function purchaseItem(state: PlayerState, itemId: string): ActionResult {
  const item = ITEM_BY_ID[itemId];
  if (!item || !item.shop) return { state, message: "Cet article n'est pas en vente.", ok: false };

  if (state.inventory.includes(itemId)) {
    return equipItem(state, itemId);
  }
  if (state.credits < item.price) {
    return { state, message: "Pas assez de crédits pour cet article.", ok: false };
  }

  const reputationBonus = state.characterId === "amara" ? 2 : 0;
  const next: PlayerState = {
    ...state,
    credits: state.credits - item.price,
    reputation: clamp(state.reputation + reputationBonus),
    inventory: [...state.inventory, itemId],
    equipped: [...state.equipped.filter((id) => ITEM_BY_ID[id]?.slot !== item.slot), itemId],
  };

  return {
    state: next,
    message: `${item.name} acheté${reputationBonus ? " · +2 réputation" : ""}.`,
    ok: true,
  };
}

export function equipItem(state: PlayerState, itemId: string): ActionResult {
  const item = ITEM_BY_ID[itemId];
  if (!item || !state.inventory.includes(itemId) || item.slot === "mission") {
    return { state, message: "Cet article n'est pas disponible.", ok: false };
  }

  const isEquipped = state.equipped.includes(itemId);
  const next: PlayerState = {
    ...state,
    equipped: isEquipped
      ? state.equipped.filter((id) => id !== itemId)
      : [...state.equipped.filter((id) => ITEM_BY_ID[id]?.slot !== item.slot), itemId],
  };
  return { state: next, message: isEquipped ? `${item.name} retiré.` : `${item.name} équipé.`, ok: true };
}

export function acceptMission(state: PlayerState): ActionResult {
  if (state.mission.status === "toPickup" || state.mission.status === "toDeliver") {
    return { state, message: "Ta livraison est déjà en cours.", ok: false };
  }
  return {
    state: { ...state, mission: { ...state.mission, status: "toPickup" } },
    message: "Mission acceptée : récupère le colis au Marché Central.",
    ok: true,
  };
}

export function pickupPackage(state: PlayerState): ActionResult {
  if (state.mission.status !== "toPickup") {
    return { state, message: "Aucune livraison à récupérer pour le moment.", ok: false };
  }
  return {
    state: {
      ...state,
      inventory: state.inventory.includes("colis-express") ? state.inventory : [...state.inventory, "colis-express"],
      mission: { ...state.mission, status: "toDeliver" },
    },
    message: "Colis récupéré. Ramène-le au Studio Nomad !",
    ok: true,
  };
}

export function completeMission(state: PlayerState): ActionResult {
  if (state.mission.status !== "toDeliver") {
    return { state, message: "Le colis n'est pas encore en ta possession.", ok: false };
  }

  const reward = state.characterId === "malik" ? Math.round(MISSION_REWARD * 1.1) : MISSION_REWARD;
  const next: PlayerState = {
    ...state,
    credits: state.credits + reward,
    energy: clamp(state.energy - 10),
    mood: clamp(state.mood - 5),
    reputation: clamp(state.reputation + 5),
    xp: state.xp + MISSION_XP,
    ...advanceTime(state, 60),
    inventory: state.inventory.filter((id) => id !== "colis-express"),
    equipped: state.equipped.filter((id) => id !== "colis-express"),
    mission: { status: "completed", completedCount: state.mission.completedCount + 1 },
  };

  const leveledUp = levelFromXp(next.xp) > levelFromXp(state.xp);
  return {
    state: next,
    message: `Livraison terminée ! +${reward.toLocaleString("fr-FR")} crédits${leveledUp ? " · Niveau supérieur !" : ""}.`,
    ok: true,
  };
}

export function restAtHome(state: PlayerState): ActionResult {
  const recovery = state.characterId === "noah" ? 40 : 30;
  return {
    state: {
      ...state,
      energy: clamp(state.energy + recovery),
      mood: clamp(state.mood + 15),
      day: state.day + 1,
      minutes: 9 * 60,
    },
    message: `Nouvelle journée ! Énergie restaurée${state.characterId === "noah" ? " (+10 bonus Noah)" : ""}.`,
    ok: true,
  };
}

export function eatAtRestaurant(state: PlayerState): ActionResult {
  if (state.credits < 500) return { state, message: "Il te faut 500 crédits pour ce repas.", ok: false };
  return {
    state: {
      ...state,
      credits: state.credits - 500,
      mood: clamp(state.mood + 20),
      energy: clamp(state.energy + 5),
      ...advanceTime(state, 30),
    },
    message: "Repas savoureux : +20 moral, +5 énergie.",
    ok: true,
  };
}

export function characterPerk(characterId: CharacterId) {
  return CHARACTER_BY_ID[characterId].perkDescription;
}

// Vehicles: buying one adds it to the garage and equips it straight away.
export function buyVehicle(state: PlayerState, vehicleId: string): ActionResult {
  const vehicle = VEHICLE_BY_ID[vehicleId];
  if (!vehicle) return { state, message: "Ce véhicule n'existe pas.", ok: false };
  if (state.vehicles.includes(vehicleId)) return equipVehicle(state, vehicleId);
  if (state.credits < vehicle.price) return { state, message: `Il te faut ${formatCredits(vehicle.price)} pour ce véhicule.`, ok: false };
  return {
    state: {
      ...state,
      credits: state.credits - vehicle.price,
      vehicles: [...state.vehicles, vehicleId],
      vehicle: vehicleId,
      vehicleState: { ...state.vehicleState, [vehicleId]: { fuel: 100, condition: 100 } },
    },
    message: `${vehicle.name} acheté et équipé.`,
    ok: true,
  };
}

// Equips an owned vehicle, or walks again when vehicleId is null.
export function equipVehicle(state: PlayerState, vehicleId: string | null): ActionResult {
  if (vehicleId === null) {
    return { state: { ...state, vehicle: null }, message: "Tu marches à nouveau.", ok: true };
  }
  if (!state.vehicles.includes(vehicleId)) return { state, message: "Tu ne possèdes pas ce véhicule.", ok: false };
  const vehicle = VEHICLE_BY_ID[vehicleId];
  if (state.vehicle === vehicleId) return { state: { ...state, vehicle: null }, message: `${vehicle.name} garé.`, ok: true };
  return { state: { ...state, vehicle: vehicleId }, message: `${vehicle.name} équipé.`, ok: true };
}

export function speedMultiplier(vehicleId: string | null) {
  return vehicleId && VEHICLE_BY_ID[vehicleId] ? VEHICLE_BY_ID[vehicleId].speedMultiplier : 1;
}

// Vehicle upkeep and driving ------------------------------------------------

export function vehicleCondition(state: PlayerState, vehicleId: string): VehicleCondition {
  return state.vehicleState[vehicleId] ?? { fuel: 100, condition: 100 };
}

// A vehicle is usable when it has fuel (if it needs some) and is not broken down.
export function isVehicleOperational(state: PlayerState) {
  if (!state.vehicle) return false;
  const vehicle = VEHICLE_BY_ID[state.vehicle];
  const condition = vehicleCondition(state, state.vehicle);
  if (condition.condition <= 0) return false;
  return !vehicle.needsFuel || condition.fuel > 0;
}

// Skill (driving) reduces wear and fuel use by 5 % per point.
export function drivingFactor(state: PlayerState) {
  return 1 - 0.05 * state.stats.driving;
}

export function driveDistance(state: PlayerState, pixels: number): PlayerState {
  if (!state.vehicle || pixels <= 0) return state;
  const vehicle = VEHICLE_BY_ID[state.vehicle];
  const current = vehicleCondition(state, state.vehicle);
  const factor = drivingFactor(state) * (pixels / 1000);
  return {
    ...state,
    vehicleState: {
      ...state.vehicleState,
      [state.vehicle]: {
        fuel: vehicle.needsFuel ? Math.max(0, +(current.fuel - vehicle.fuelPer1000 * factor).toFixed(2)) : current.fuel,
        condition: Math.max(0, +(current.condition - vehicle.wearPer1000 * factor).toFixed(2)),
      },
    },
  };
}

export function refuelVehicle(state: PlayerState, vehicleId: string): ActionResult {
  const vehicle = VEHICLE_BY_ID[vehicleId];
  if (!vehicle || !state.vehicles.includes(vehicleId)) return { state, message: "Tu ne possèdes pas ce véhicule.", ok: false };
  if (!vehicle.needsFuel) return { state, message: `${vehicle.name} n’utilise pas d’essence.`, ok: false };
  const current = vehicleCondition(state, vehicleId);
  const missing = Math.ceil(100 - current.fuel);
  if (missing <= 0) return { state, message: "Le réservoir est déjà plein.", ok: false };
  const cost = missing * FUEL_PRICE;
  if (state.credits < cost) return { state, message: `Il te faut ${formatCredits(cost)} pour le plein.`, ok: false };
  return {
    state: {
      ...state,
      credits: state.credits - cost,
      vehicleState: { ...state.vehicleState, [vehicleId]: { ...current, fuel: 100 } },
      ...advanceTime(state, 5),
    },
    message: `Plein fait · -${formatCredits(cost)}.`,
    ok: true,
  };
}

export function repairVehicle(state: PlayerState, vehicleId: string): ActionResult {
  const vehicle = VEHICLE_BY_ID[vehicleId];
  if (!vehicle || !state.vehicles.includes(vehicleId)) return { state, message: "Tu ne possèdes pas ce véhicule.", ok: false };
  const current = vehicleCondition(state, vehicleId);
  const missing = Math.ceil(100 - current.condition);
  if (missing <= 0) return { state, message: "Ce véhicule est en parfait état.", ok: false };
  const cost = missing * REPAIR_PRICE;
  if (state.credits < cost) return { state, message: `Il te faut ${formatCredits(cost)} pour la révision.`, ok: false };
  return {
    state: {
      ...state,
      credits: state.credits - cost,
      vehicleState: { ...state.vehicleState, [vehicleId]: { ...current, condition: 100 } },
      ...advanceTime(state, 60),
    },
    message: `${vehicle.name} révisé · -${formatCredits(cost)}.`,
    ok: true,
  };
}

// Skill points: one per level above 1, minus those already spent.
export function availableSkillPoints(state: PlayerState) {
  const spent = state.stats.driving + state.stats.defense;
  return Math.max(0, levelFromXp(state.xp) - 1 - spent);
}

export function spendSkillPoint(state: PlayerState, stat: DriveStat): ActionResult {
  if (availableSkillPoints(state) <= 0) return { state, message: "Aucun point de compétence disponible.", ok: false };
  if (state.stats[stat] >= MAX_SKILL_LEVEL) return { state, message: "Compétence déjà au maximum.", ok: false };
  const label = stat === "driving" ? "Conduite" : "Défense";
  return {
    state: { ...state, stats: { ...state.stats, [stat]: state.stats[stat] + 1 } },
    message: `${label} +1.`,
    ok: true,
  };
}

// Street encounters (non-lethal): roll is a number from 0 to 99 supplied by the caller.
export function encounterWeaponBonus(state: PlayerState) {
  if (state.equipped.includes("pistolet-impulsion")) return 20;
  if (state.equipped.includes("baton-marche")) return 10;
  return 0;
}

export function resolveEncounter(state: PlayerState, choice: EncounterChoice, roll: number): ActionResult {
  if (choice === "pay") {
    const amount = Math.min(300, state.credits);
    return {
      state: { ...state, credits: state.credits - amount, mood: clamp(state.mood - 8) },
      message: amount > 0 ? `Tu donnes ${formatCredits(amount)}. Il disparaît dans la foule.` : "Tu n’as rien à donner. Il repart.",
      ok: true,
      outcome: "neutral",
    };
  }
  if (choice === "talk") {
    const chance = 35 + state.reputation / 2;
    const success = roll < chance;
    return {
      state: {
        ...state,
        mood: clamp(state.mood + (success ? 4 : -6)),
        reputation: clamp(state.reputation + (success ? 2 : 0)),
        ...advanceTime(state, 5),
      },
      message: success ? "Tu le convaincs de passer son chemin. Il s’éloigne en riant." : "Il insiste et te suit un moment avant de partir.",
      ok: true,
      outcome: success ? "success" : "failure",
    };
  }
  if (choice === "weapon") {
    const chance = 45 + state.stats.defense * 6 + encounterWeaponBonus(state);
    const success = roll < chance;
    if (success) {
      return {
        state: { ...state, xp: state.xp + 15, mood: clamp(state.mood + 3), energy: clamp(state.energy - 4), ...advanceTime(state, 10) },
        message: "L’agresseur est étourdi et tombe au sol. Tu t’éloignes, sans une égratignure.",
        ok: true,
        outcome: "success",
      };
    }
    return {
      state: { ...state, credits: Math.max(0, state.credits - 400), energy: clamp(state.energy - 10), mood: clamp(state.mood - 10), ...advanceTime(state, 10) },
      message: "Il esquive et t’arrache 400 crédits avant de disparaître.",
      ok: true,
      outcome: "failure",
    };
  }
  // flee
  const success = roll < 55;
  return {
    state: { ...state, energy: clamp(state.energy - 5), ...advanceTime(state, 5), credits: success ? state.credits : Math.max(0, state.credits - 150) },
    message: success ? "Tu échappes à l’agresseur en courant." : "Il te rattrape et te prend 150 crédits.",
    ok: true,
    outcome: success ? "success" : "failure",
  };
}

// Bus: boards at a stop of the line and rides to another stop, paying per stop passed.
export function busFare(fromId: string, toId: string) {
  const from = BUS_STOPS.findIndex((stop) => stop.id === fromId);
  const to = BUS_STOPS.findIndex((stop) => stop.id === toId);
  const stops = Math.abs(to - from);
  return { stops, fare: BUS.baseFare + BUS.extraStopFare * Math.max(0, stops - 1), minutes: BUS.minutesPerStop * stops };
}

export function takeBus(state: PlayerState, fromId: string, toId: string): ActionResult {
  const from = BUS_STOP_BY_ID[fromId];
  const destination = BUS_STOP_BY_ID[toId];
  if (!from || !destination) return { state, message: "Cet arrêt n’existe pas.", ok: false };
  if (fromId === toId) return { state, message: "Tu es déjà à cet arrêt.", ok: false };
  if (Math.hypot(state.position.x - from.x, state.position.y - from.y) > 160) {
    return { state, message: "Il faut être à l’arrêt pour prendre le bus.", ok: false };
  }
  const { fare, minutes } = busFare(fromId, toId);
  if (state.credits < fare) return { state, message: `Il te faut ${fare} crédits pour ce trajet.`, ok: false };
  return {
    state: {
      ...state,
      credits: state.credits - fare,
      energy: clamp(state.energy - 2),
      ...advanceTime(state, minutes),
      position: { x: destination.x, y: destination.y - 30 },
    },
    message: `Bus vers ${destination.name} · -${fare} crédits · ${minutes} min.`,
    ok: true,
  };
}

// District scenes: a paid or free option with its effects and a reply line.
export function applyDistrictOption(state: PlayerState, districtId: string, optionId: string): ActionResult {
  const scene = DISTRICT_SCENES[districtId];
  const option = scene?.options.find((item) => item.id === optionId);
  if (!option) return { state, message: "Rien à faire ici pour le moment.", ok: false };
  if (state.credits < option.cost) return { state, message: `Il te faut ${formatCredits(option.cost)} pour cela.`, ok: false };
  const effects = option.effects;
  return {
    state: {
      ...state,
      credits: state.credits - option.cost,
      energy: clamp(state.energy + (effects.energy ?? 0)),
      mood: clamp(state.mood + (effects.mood ?? 0)),
      reputation: clamp(state.reputation + (effects.reputation ?? 0)),
      xp: state.xp + (effects.xp ?? 0),
      ...advanceTime(state, option.minutes),
    },
    message: option.reply,
    ok: true,
  };
}

// Collisions: a car damages the vehicle, a walker loses energy, a pedestrian hit costs reputation.
export function applyCrash(state: PlayerState, kind: CrashKind): ActionResult {
  if (kind === "car" && state.vehicle) {
    const current = vehicleCondition(state, state.vehicle);
    const vehicle = VEHICLE_BY_ID[state.vehicle];
    return {
      state: {
        ...state,
        energy: clamp(state.energy - 3),
        mood: clamp(state.mood - 3),
        vehicleState: { ...state.vehicleState, [state.vehicle]: { ...current, condition: clamp(current.condition - 4, 0, 100) } },
      },
      message: `Choc avec une voiture ! ${vehicle.name} abîmé (-4 % d’état).`,
      ok: true,
    };
  }
  if (kind === "pedestrian") {
    return {
      state: { ...state, reputation: clamp(state.reputation - 4), mood: clamp(state.mood - 6) },
      message: "Tu as bousculé un passant. Il se relève, furieux, mais sans gravité.",
      ok: true,
    };
  }
  return {
    state: { ...state, energy: clamp(state.energy - 8), mood: clamp(state.mood - 4) },
    message: "Une voiture t’a frôlé. Tu sursautes.",
    ok: true,
  };
}
