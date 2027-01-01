// Conduite des véhicules de /city : modèle de direction simple (vitesse + cap) et collisions.
// Convention : cap (yaw) 0 = +Z ; avant = (sin yaw, cos yaw) ; yaw croissant = virage à gauche vu du conducteur.
import { resolveCollision, type Building } from './layout';

export const CAR_HALF_WIDTH = 1.0; // demi-largeur de la voiture pour les collisions (m)
export const CAR_START_YAW = Math.PI; // à l'entrée : avant = -Z, comme la touche W du piéton

const MAX_FWD = 14; // m/s (≈ 50 km/h)
const MAX_REV = 5;
const ACCEL = 6;
const BRAKE = 14;
const DRAG = 3; // ralentissement sans commande
const TURN = 1.8; // rad/s à pleine direction et vitesse ≥ 3 m/s

export type CarState = { x: number; z: number; yaw: number; v: number };
export type CarInput = { throttle: number; steer: number }; // throttle : +1 avant, -1 frein/recul ; steer : +1 gauche, -1 droite

export function stepCar(s: CarState, i: CarInput, dt: number): CarState {
  let v = s.v;
  if (i.throttle > 0) v = v < 0 ? v + BRAKE * dt : v + ACCEL * dt;
  else if (i.throttle < 0) v = v > 0.3 ? v - BRAKE * dt : Math.max(-MAX_REV, v - ACCEL * dt);
  else {
    const d = DRAG * dt;
    v = Math.abs(v) <= d ? 0 : v - Math.sign(v) * d;
  }
  v = Math.min(MAX_FWD, Math.max(-MAX_REV, v));
  const turn = i.steer * TURN * Math.min(1, Math.abs(v) / 3) * (v < 0 ? -1 : 1);
  const yaw = s.yaw + turn * dt;
  return { x: s.x + Math.sin(yaw) * v * dt, z: s.z + Math.cos(yaw) * v * dt, yaw, v };
}

// Collisions : la voiture est représentée par trois cercles (avant, centre, arrière) sur son axe.
// On prend la correction la plus forte et on indique s'il y a eu contact.
export function collideCar(x: number, z: number, yaw: number, hz: number, boxes: Building[]): { x: number; z: number; hit: boolean } {
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const off = Math.max(0, hz - CAR_HALF_WIDTH);
  const samples: [number, number][] = [[0, 0], [fx * off, fz * off], [-fx * off, -fz * off]];
  let best = { dx: 0, dz: 0 };
  let hit = false;
  for (const [ox, oz] of samples) {
    const px = x + ox, pz = z + oz;
    const [qx, qz] = resolveCollision(px, pz, CAR_HALF_WIDTH, boxes);
    const dx = qx - px, dz = qz - pz;
    if (Math.abs(dx) > 1e-4 || Math.abs(dz) > 1e-4) hit = true;
    if (dx * dx + dz * dz > best.dx * best.dx + best.dz * best.dz) best = { dx, dz };
  }
  return { x: x + best.dx, z: z + best.dz, hit };
}

// Véhicule abandonné : orientation ramenée au quart de tour le plus proche (boîte de collision exacte).
export function snapYaw(yaw: number): number {
  return Math.round(yaw / (Math.PI / 2)) * (Math.PI / 2);
}
export function isQuarterTurn(yaw: number): boolean {
  return Math.round(yaw / (Math.PI / 2)) % 2 !== 0;
}
