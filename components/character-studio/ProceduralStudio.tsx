'use client';
// Studio provisoire : affiché tant que amara.glb n'est pas dans public/assets/characters/amara/.
// Montre les trois personnages PS2 provisoires. Ce n'est PAS le personnage final.
import { useCallback, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import ProceduralCharacter, { CLIPS, type Clip } from './ProceduralCharacter';
import { CHARACTERS, SLOTS, SLOT_LABEL, type CharacterDef, type Slot } from './characters';

// Tenue d'ouverture : celle issue de la planche de design, sinon la première.
const plankSlot = (c: CharacterDef): Slot => SLOTS.find(s => c.outfits[s].source === 'planche') ?? SLOTS[0];

const btn = (active: boolean): React.CSSProperties => ({
  padding: '10px 14px', minHeight: 44, fontWeight: active ? 700 : 400,
  border: active ? '2px solid #222' : '1px solid #999', background: active ? '#f0e6d2' : '#fff', borderRadius: 6,
});
const row: React.CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: 8, padding: 8 };

export default function ProceduralStudio() {
  const [charId, setCharId] = useState(CHARACTERS[0].id);
  const [slot, setSlot] = useState<Slot>(plankSlot(CHARACTERS[0]));
  const [clip, setClip] = useState<Clip>('Idle');
  const [clips, setClips] = useState<string[]>([...CLIPS]);
  const [accessories, setAccessories] = useState<string[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  const character = CHARACTERS.find(c => c.id === charId) ?? CHARACTERS[0];
  const current = character.outfits[slot];

  const onReady = useCallback((c: string[], a: string[]) => { setClips(c); setAccessories(a); }, []);

  const pick = (id: string) => {
    const c = CHARACTERS.find(x => x.id === id);
    setCharId(id); setHidden([]); if (c) setSlot(plankSlot(c));
  };

  return (
    <main style={{ height: '100dvh', display: 'flex', flexDirection: 'column', fontFamily: 'system-ui, sans-serif' }}>
      <p role="status" style={{ margin: 0, padding: '8px 12px', background: '#ffe9a8', color: '#4a3500', fontSize: 14 }}>
        <strong>MODÈLE PROVISOIRE (PS2)</strong> : personnage créé dans le code, pas le personnage final.
        Le vrai modèle remplacera ce rendu dès que <code>amara.glb</code> sera déposé.
      </p>
      <div style={{ flex: 1, minHeight: 0, touchAction: 'none', background: '#c9d3dc' }}>
        <Canvas dpr={[1, 1.5]} camera={{ position: [0, 1.25, 3.4], fov: 35 }}>
          <hemisphereLight intensity={1.2} groundColor="#6b5d4f" />
          <directionalLight position={[2, 4, 3]} intensity={1.8} />
          <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.6, 10]} />
            <meshLambertMaterial color="#8f9a7a" flatShading />
          </mesh>
          <ProceduralCharacter
            key={character.id}
            character={character}
            onReady={onReady}
            clip={clip}
            slot={slot}
            hidden={hidden}
          />
          <OrbitControls target={[0, 0.9, 0]} minDistance={0.8} maxDistance={6} enablePan={false} />
        </Canvas>
      </div>

      <div style={row} aria-label="Personnage">
        {CHARACTERS.map(c => (
          <button key={c.id} aria-pressed={c.id === charId} onClick={() => pick(c.id)} style={btn(c.id === charId)}>{c.label}</button>
        ))}
      </div>
      <div style={row} aria-label="Tenue">
        {SLOTS.map(s => (
          <button key={s} aria-pressed={s === slot} onClick={() => setSlot(s)} style={btn(s === slot)}>
            {SLOT_LABEL[s]}{character.outfits[s].source === 'proposition' ? ' (à valider)' : ''}
          </button>
        ))}
      </div>
      <div style={row} aria-label="Animation">
        {clips.map(c => (
          <button key={c} aria-pressed={c === clip} onClick={() => setClip(c as Clip)} style={btn(c === clip)}>{c}</button>
        ))}
      </div>
      {accessories.length > 0 && (
        <div style={row} aria-label="Accessoires">
          {accessories.map(a => (
            <button key={a} aria-pressed={!hidden.includes(a)} style={btn(!hidden.includes(a))}
              onClick={() => setHidden(h => h.includes(a) ? h.filter(x => x !== a) : [...h, a])}>
              {a.slice(4)}
            </button>
          ))}
        </div>
      )}
      <p style={{ margin: 0, padding: '4px 12px 10px', fontSize: 12, color: '#555' }}>
        Tenue « {SLOT_LABEL[slot]} » de {character.label} : {current.source === 'planche'
          ? 'd’après la planche de design du Drive.'
          : 'proposition, à valider (pas de planche pour cette tenue).'}
        {' '}Glisser pour tourner, molette ou pincement pour zoomer.
      </p>
    </main>
  );
}
