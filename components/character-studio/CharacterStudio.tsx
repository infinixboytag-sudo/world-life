'use client';
import { Component, ReactNode, Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useAnimations, useGLTF, Html } from '@react-three/drei';
import type { Mesh } from 'three';

const URL = '/assets/characters/amara/amara.glb';
const OUTFITS = { Casual: 'Outfit_Casual_', Professionnelle: 'Outfit_Pro_', Voyage: 'Outfit_Travel_' };
type Outfit = keyof typeof OUTFITS;

class Guard extends Component<{ children: ReactNode }, { error?: string }> {
  state: { error?: string } = {};
  static getDerivedStateFromError(e: Error) { return { error: e.message }; }
  render() {
    return this.state.error
      ? <p role="alert">Le modèle n’a pas pu être affiché : {this.state.error}</p>
      : this.props.children;
  }
}

function Amara({ outfit, clip, hidden, onReady }: {
  outfit: Outfit; clip: string; hidden: string[];
  onReady: (clips: string[], accessories: string[]) => void;
}) {
  const { scene, animations } = useGLTF(URL);
  const { actions } = useAnimations(animations, scene);

  useEffect(() => {
    const acc: string[] = [];
    scene.traverse(o => { if (o.name.startsWith('Acc_')) acc.push(o.name); });
    onReady(animations.map(a => a.name), acc);
  }, [scene, animations, onReady]);

  // Visibilité seule : toutes les pièces restent liées à la même armature.
  useEffect(() => {
    scene.traverse(o => {
      if (o.name.startsWith('Outfit_')) o.visible = o.name.startsWith(OUTFITS[outfit]);
      if (o.name.startsWith('Acc_')) o.visible = !hidden.includes(o.name);
      if ((o as Mesh).isMesh) o.frustumCulled = false;
    });
  }, [scene, outfit, hidden]);

  useEffect(() => {
    const a = actions[clip];
    a?.reset().fadeIn(0.25).play();
    return () => { a?.fadeOut(0.25); };
  }, [actions, clip]);

  return <primitive object={scene} />;
}

export default function CharacterStudio() {
  const [status, setStatus] = useState<'check' | 'ok' | 'missing'>('check');
  const [outfit, setOutfit] = useState<Outfit>('Casual');
  const [clip, setClip] = useState('Idle');
  const [clips, setClips] = useState<string[]>([]);
  const [accessories, setAccessories] = useState<string[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [ready] = useState(() => (c: string[], a: string[]) => { setClips(c); setAccessories(a); });

  useEffect(() => {
    fetch(URL, { method: 'HEAD' })
      .then(r => setStatus(r.ok ? 'ok' : 'missing'))
      .catch(() => setStatus('missing'));
  }, []);

  if (status === 'check') return <p>Recherche du modèle…</p>;
  if (status === 'missing')
    return <p role="alert">Fichier absent : placez amara.glb dans public/assets/characters/amara/.</p>;

  const button = (label: string, active: boolean, onClick: () => void) =>
    <button key={label} aria-pressed={active} onClick={onClick}
      style={{ padding: '10px 14px', minHeight: 44, fontWeight: active ? 700 : 400 }}>{label}</button>;
  const row = { display: 'flex', flexWrap: 'wrap', gap: 8, padding: 8 } as const;

  return (
    <main style={{ height: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1, minHeight: 0, touchAction: 'none' }}>
        <Guard>
          <Canvas dpr={[1, 1.5]} camera={{ position: [0, 1.2, 3], fov: 35 }}>
            <hemisphereLight intensity={1.4} />
            <directionalLight position={[2, 4, 3]} intensity={2} />
            <Suspense fallback={<Html center>Chargement d’Amara…</Html>}>
              <Amara outfit={outfit} clip={clip} hidden={hidden} onReady={ready} />
            </Suspense>
            <OrbitControls target={[0, 0.9, 0]} minDistance={0.6} maxDistance={6} enablePan={false} />
          </Canvas>
        </Guard>
      </div>
      <div style={row}>{(Object.keys(OUTFITS) as Outfit[]).map(o => button(o, o === outfit, () => setOutfit(o)))}</div>
      <div style={row}>{clips.map(c => button(c, c === clip, () => setClip(c)))}</div>
      <div style={row}>{accessories.map(a => button(a.slice(4), !hidden.includes(a),
        () => setHidden(h => h.includes(a) ? h.filter(x => x !== a) : [...h, a])))}</div>
    </main>
  );
}
