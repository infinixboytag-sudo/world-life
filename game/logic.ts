import { BUS, CHARACTER_BY_ID, ITEM_BY_ID, LOCATIONS, MISSION_REWARD, MISSION_XP, START_POSITION, VEHICLE_BY_ID } from "./data";
import type { ActionResult, CharacterId, PlayerState } from "./types";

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
    mission: { status: "available", completedCount: 0 },
    career: { jobId: null, rank: 1, shifts: 0 },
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

// Bus: pays the fare, spends time and drops the player next to the chosen place.
export function takeBus(state: PlayerState, destinationId: string): ActionResult {
  const destination = LOCATIONS.find((location) => location.id === destinationId);
  if (!destination || !(BUS.destinations as readonly string[]).includes(destinationId)) {
    return { state, message: "Cette destination n'est pas desservie.", ok: false };
  }
  if (state.credits < BUS.fare) return { state, message: `Il te faut ${BUS.fare} crédits pour le bus.`, ok: false };
  const time = advanceTime(state, BUS.minutes);
  return {
    state: {
      ...state,
      credits: state.credits - BUS.fare,
      energy: clamp(state.energy - 2),
      ...time,
      position: { x: destination.x, y: destination.y + 90 },
    },
    message: `Bus vers ${destination.name} · -${BUS.fare} crédits.`,
    ok: true,
  };
}
