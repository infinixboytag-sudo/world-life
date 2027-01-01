// Disposition de la ville de test : six quartiers réels de Douala (noms repris de game/data.ts),
// découpés en zones indépendantes. Rendu et collisions utilisent les mêmes données.
import { VEHICLES } from './vehicles';

export const BLOCK = 24;
export const ROAD = 8;
export const CELL = BLOCK + ROAD;
export const HALF_BLOCK = BLOCK * 0.4; // demi-côté visible du bâtiment (0,8 × BLOCK)

// Distance (m) à partir de laquelle un quartier se charge / se décharge (hystérésis).
export const LOAD_RADIUS = 140;
export const UNLOAD_RADIUS = 175;

export type District = { id: string; name: string; i0: number; i1: number; j0: number; j1: number };
// model : index dans VEHICLES (véhicule garé) ; hx/hz : demi-dimensions de la boîte de collision.
export type Building = { district: string; x: number; z: number; h: number; hue: number; light: number; model?: number; hx?: number; hz?: number; id?: string };

// Plages de cellules (indices i, j) ; une cellule = CELL mètres, centrée sur (i·CELL + CELL/2).
export const DISTRICTS: District[] = [
  { id: 'centre', name: 'Centre-ville', i0: -2, i1: 1, j0: -2, j1: 1 },
  { id: 'bonanjo', name: 'Bonanjo', i0: -6, i1: -3, j0: -3, j1: 1 },
  { id: 'akwa', name: 'Akwa', i0: -2, i1: 1, j0: 2, j1: 5 },
  { id: 'route-ouest', name: 'Route de l’Ouest', i0: 2, i1: 5, j0: -2, j1: 1 },
  { id: 'bonamoussadi', name: 'Bonamoussadi', i0: 2, i1: 5, j0: 2, j1: 5 },
  { id: 'deido', name: 'Deido', i0: 6, i1: 9, j0: -2, j1: 1 },
];

// Générateur déterministe : même ville à chaque rendu.
export function districtBuildings(d: District): Building[] {
  let seed = (d.i0 * 31 + d.j0 * 17 + 7) >>> 0 || 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out: Building[] = [];
  for (let i = d.i0; i <= d.i1; i++) {
    for (let j = d.j0; j <= d.j1; j++) {
      const x = i * CELL + CELL / 2;
      const z = j * CELL + CELL / 2;
      const h = 6 + Math.floor(rnd() * 5) * 4;
      out.push({ district: d.id, x, z, h, hue: 0.08, light: 0.45 + rnd() * 0.25 });
    }
  }
  return out;
}

// Véhicules garés sur la rue ouest de chaque quartier, un par tronçon de rue (modèle déterministe).
export function districtVehicles(d: District): Building[] {
  const out: Building[] = [];
  const n = VEHICLES.length;
  for (let j = d.j0; j <= d.j1; j++) {
    const model = (((d.i0 * 7 + j * 3 + 10) % n) + n) % n;
    const v = VEHICLES[model];
    out.push({
      district: d.id, x: d.i0 * CELL + 1.5, z: j * CELL + CELL / 2, h: v.h, hue: 0, light: 0,
      model, hx: v.hx, hz: v.hz, id: `${d.id}-${j}`,
    });
  }
  return out;
}

export function districtCentre(d: District): [number, number] {
  return [((d.i0 + d.i1 + 1) / 2) * CELL, ((d.j0 + d.j1 + 1) / 2) * CELL];
}

// Quartier qui contient le point (x, z), ou null (rue ou hors ville).
export function districtAt(x: number, z: number): District | null {
  for (const d of DISTRICTS) {
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL);
    if (i >= d.i0 && i <= d.i1 && j >= d.j0 && j <= d.j1) return d;
  }
  return null;
}

// Pour un cercle (joueur) de rayon r, renvoie la position corrigée hors des bâtiments.
export function resolveCollision(x: number, z: number, r: number, list: Building[]): [number, number] {
  let px = x, pz = z;
  for (const b of list) {
    const dx = px - b.x, dz = pz - b.z;
    const ex = (b.hx ?? HALF_BLOCK) + r, ez = (b.hz ?? HALF_BLOCK) + r;
    if (Math.abs(dx) < ex && Math.abs(dz) < ez) {
      const penX = ex - Math.abs(dx), penZ = ez - Math.abs(dz);
      if (penX < penZ) px = b.x + Math.sign(dx || 1) * ex;
      else pz = b.z + Math.sign(dz || 1) * ez;
    }
  }
  return [px, pz];
}
