// Personnages non joueurs de /city (les trois personnes sociales du jeu). Positions dans la ville de test.
import type { SocialPersonId } from '@/game/types';

export type Npc = { id: SocialPersonId; name: string; x: number; z: number; color: string };

export const NPCS: Npc[] = [
  { id: 'kevin', name: 'Kevin', x: 0, z: 8, color: '#80ed99' },
  { id: 'aicha', name: 'Aïcha', x: -64, z: -8, color: '#f4d35e' },
  { id: 'lea', name: 'Léa', x: -32, z: -8, color: '#e76f51' },
];

export const NPC_REACH = 3.0; // distance maximale pour parler (m)

export function nearestNpcId(x: number, z: number): SocialPersonId | null {
  let best: SocialPersonId | null = null;
  let bestD = NPC_REACH;
  for (const n of NPCS) {
    const d = Math.hypot(n.x - x, n.z - z);
    if (d < bestD) { bestD = d; best = n.id; }
  }
  return best;
}

export function npcName(id: SocialPersonId): string {
  return NPCS.find((n) => n.id === id)?.name ?? id;
}
