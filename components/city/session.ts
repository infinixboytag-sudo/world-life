'use client';
// Session de /city : même sauvegarde que le jeu Phaser (clé localStorage + synchronisation Neon).
// Les actions réutilisent la logique existante (game/career.ts, game/missions.ts) ; rien n'est dupliqué ici.
import { loadGame, saveGame } from '@/game/save';
import { scheduleCloudSave } from '@/game/cloud';
import { evaluateMissions, startMission, withCounter } from '@/game/missions';
import { socialize } from '@/game/career';
import type { ActionResult, PlayerState, SocialPersonId } from '@/game/types';

// Comme le jeu Phaser au démarrage : les étapes d'histoire se débloquent en mémoire (rien n'est sauvegardé ici).
export function readSession(): PlayerState | null {
  const saved = loadGame();
  return saved ? evaluateMissions(saved).state : null;
}

// Sauvegarde après chaque action : les missions sont réévaluées (récompense versée une seule fois, au passage en « réussie »).
export function commitState(next: PlayerState): { state: PlayerState; message: string } {
  const evaluated = evaluateMissions(next);
  saveGame(evaluated.state);
  scheduleCloudSave(evaluated.state);
  const message = evaluated.completed
    .map((m) => `Mission réussie : ${m.title} (+${m.reward.credits.toLocaleString('fr-FR')} cr)`)
    .join(' · ');
  return { state: evaluated.state, message };
}

export function talkTo(state: PlayerState, person: SocialPersonId): ActionResult {
  return withCounter(socialize(state, person, 'talk'), `social:${person}:talk`);
}

export function outingWith(state: PlayerState, person: SocialPersonId): ActionResult {
  return withCounter(socialize(state, person, 'outing'), `social:${person}:outing`);
}

export function acceptBoardMission(state: PlayerState, missionId: string): ActionResult {
  return startMission(state, missionId);
}
