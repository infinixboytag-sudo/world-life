'use client';
// Interface HTML de /city : tableau de missions (J) et dialogue avec un personnage (E).
// Chaque bouton appelle une action réelle ; rien n'est simulé.
import { MISSIONS, MAX_ACTIVE_MISSIONS } from '@/game/data';
import { featuredMission, missionProgress } from '@/game/missions';
import type { PlayerState, SocialPersonId } from '@/game/types';
import { npcName } from './npcs';

const STATUS: Record<string, string> = { available: 'Disponible', active: 'En cours', success: 'Réussie', failed: 'Échouée' };

const box: React.CSSProperties = {
  position: 'absolute', background: 'rgba(13,17,23,.94)', color: '#fff', font: '14px system-ui',
  borderRadius: 10, padding: 16, boxShadow: '0 8px 30px rgba(0,0,0,.5)', pointerEvents: 'auto',
};
const button: React.CSSProperties = {
  background: '#f4d35e', color: '#1b1b1b', border: 0, borderRadius: 6, padding: '6px 12px', font: '600 13px system-ui', cursor: 'pointer',
};
const ghost: React.CSSProperties = { ...button, background: 'transparent', color: '#fff', border: '1px solid #666' };

export default function CityPanels(props: {
  session: PlayerState | null | undefined;
  board: boolean;
  npc: SocialPersonId | null;
  message: string;
  onCloseBoard: () => void;
  onStart: (missionId: string) => void;
  onCloseNpc: () => void;
  onTalk: (person: SocialPersonId) => void;
  onOuting: (person: SocialPersonId) => void;
  hint: string;
}) {
  const { session, board, npc, message, hint } = props;
  // Les boutons envoient les mêmes événements clavier que le clavier physique (un seul chemin de commande).
  const key = (k: string, down: boolean) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key: k }));
  const hold = (k: string): React.HTMLAttributes<HTMLButtonElement> => ({
    onPointerDown: () => key(k, true),
    onPointerUp: () => key(k, false),
    onPointerLeave: () => key(k, false),
    onPointerCancel: () => key(k, false),
    onContextMenu: (e) => e.preventDefault(),
  });
  const pad: React.CSSProperties = { ...button, width: 52, height: 52, padding: 0, fontSize: 20, touchAction: 'none', userSelect: 'none', background: 'rgba(244,211,94,.9)' };
  const featured = session ? featuredMission(session) : null;
  const active = session ? Object.values(session.missions).filter((m) => m.status === 'active').length : 0;
  return (
    <>
      {featured && (
        <div data-testid="featured" style={{ ...box, position: 'absolute', right: 12, top: 12, maxWidth: 300, padding: '8px 12px' }}>
          <strong>Mission</strong> : {featured.mission.title} · {featured.progress}/{featured.mission.goal.target}
          <div style={{ opacity: 0.7, fontSize: 12 }}>J : tableau des missions</div>
        </div>
      )}
      {message && (
        <div data-testid="message" style={{ ...box, position: 'absolute', left: '50%', bottom: 24, transform: 'translateX(-50%)', padding: '8px 14px' }}>
          {message}
        </div>
      )}
      <button data-testid="open-board" style={{ ...button, position: 'absolute', left: '50%', bottom: 12, transform: 'translateX(-50%)' }} onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'j' }))}>
        Missions (J)
      </button>
      <div style={{ position: 'absolute', left: 12, bottom: 12, display: 'grid', gridTemplateColumns: 'repeat(3, 52px)', gridTemplateRows: 'repeat(3, 52px)', gap: 6 }}>
        <span />
        <button aria-label="Avancer" data-testid="pad-up" style={pad} {...hold('w')}>▲</button>
        <span />
        <button aria-label="Gauche" style={pad} {...hold('a')}>◀</button>
        <button aria-label="Reculer" style={pad} {...hold('s')}>▼</button>
        <button aria-label="Droite" style={pad} {...hold('d')}>▶</button>
      </div>
      <div style={{ position: 'absolute', right: 12, bottom: 12, display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
        <button style={{ ...button, background: 'rgba(244,211,94,.9)' }} {...hold(' ')}>Sauter</button>
        <button style={{ ...button, background: 'rgba(244,211,94,.9)' }} {...hold('Shift')}>Courir</button>
        {hint && (
          <button data-testid="context" style={{ ...button, background: '#80ed99' }} onClick={() => key('e', true)}>
            {hint.replace(/^E : /, '')}
          </button>
        )}
      </div>
      {session === null && (
        <div data-testid="no-save" style={{ ...box, position: 'absolute', left: '50%', top: 110, transform: 'translateX(-50%)', maxWidth: 360 }}>
          Aucune partie sur cet appareil. Crée ton personnage sur la <a href="/" style={{ color: '#f4d35e' }}>page d’accueil</a> pour jouer les missions ici.
        </div>
      )}
      {board && (
        <div data-testid="board" style={{ ...box, left: '50%', top: '50%', transform: 'translate(-50%,-50%)', width: 'min(560px, 92vw)', maxHeight: '80vh', overflowY: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <strong style={{ fontSize: 16 }}>Missions</strong>
            <button style={ghost} onClick={props.onCloseBoard}>Fermer (J)</button>
          </div>
          {!session && <p>Aucune partie chargée.</p>}
          {session && (
            <>
              <p style={{ opacity: 0.7, marginTop: 0 }}>En cours : {active}/{MAX_ACTIVE_MISSIONS}</p>
              {MISSIONS.map((m) => {
                const progress = session.missions[m.id];
                const status = progress?.status ?? 'available';
                const value = missionProgress(session, m);
                const canStart = m.kind !== 'story' && status !== 'active' && status !== 'success';
                return (
                  <div key={m.id} data-testid={`mission-${m.id}`} style={{ borderTop: '1px solid #333', padding: '10px 0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <strong>{m.title}</strong>
                      <span style={{ opacity: 0.8 }}>{STATUS[status] ?? status}</span>
                    </div>
                    <div style={{ opacity: 0.8, fontSize: 13 }}>{m.description}</div>
                    <div style={{ opacity: 0.7, fontSize: 12 }}>Lieu : {m.place} · Progression {value}/{m.goal.target} · Récompense {m.reward.credits.toLocaleString('fr-FR')} cr, {m.reward.xp} XP</div>
                    {canStart && <button style={{ ...button, marginTop: 6 }} onClick={() => props.onStart(m.id)}>Accepter</button>}
                    {m.kind === 'story' && status !== 'success' && <div style={{ opacity: 0.6, fontSize: 12 }}>Étape d’histoire : se lance seule selon l’avancement.</div>}
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}
      {npc && (
        <div data-testid="npc" style={{ ...box, left: '50%', bottom: 90, transform: 'translateX(-50%)', width: 'min(420px, 92vw)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong>{npcName(npc)}</strong>
            <button style={ghost} onClick={props.onCloseNpc}>Fermer</button>
          </div>
          {!session ? (
            <p>Aucune partie chargée : rien à faire ici pour l’instant.</p>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button style={button} onClick={() => props.onTalk(npc)}>Discuter (gratuit, 30 min)</button>
              {npc === 'lea' && <button style={button} onClick={() => props.onOuting(npc)}>Sortir au maquis (500 cr)</button>}
            </div>
          )}
        </div>
      )}
    </>
  );
}
