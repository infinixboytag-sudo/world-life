'use client';
// Route /city : décor procédural de test + personnage provisoire (GLB Amara) piloté au clavier.
// Clavier : ZQSD / WASD / flèches ; Maj = course ; la caméra suit par-derrière.
// Le saut n'a pas de clip dans le GLB provisoire : il est géré en physique, sans animation.
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, useAnimations, useGLTF } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState, type ReactElement, type MutableRefObject } from 'react';
import * as THREE from 'three';
import {
  BLOCK, ROAD, DISTRICTS, LOAD_RADIUS, UNLOAD_RADIUS, districtBuildings, districtVehicles, districtCentre, districtAt,
  resolveCollision, type Building,
} from './layout';
import { VEHICLES } from './vehicles';

const GLB = '/assets/characters/amara/amara_provisoire.glb';
const WALK = 4.2, RUN = 8.5, ACCEL = 9, DECEL = 12, GRAVITY = 26, JUMP = 9, RADIUS = 0.45;

const KEYS: Record<string, 'f' | 'b' | 'l' | 'r'> = {
  w: 'f', z: 'f', arrowup: 'f', s: 'b', arrowdown: 'b', a: 'l', q: 'l', arrowleft: 'l', d: 'r', arrowright: 'r',
};

function useKeys() {
  const down = useRef<Record<string, boolean>>({});
  useEffect(() => {
    const set = (e: KeyboardEvent, v: boolean) => {
      const k = e.key.toLowerCase();
      if (k === 'shift') down.current.shift = v;
      if (k === ' ') { down.current.jump = v; e.preventDefault(); }
      if (KEYS[k]) down.current[KEYS[k]] = v;
    };
    const kd = (e: KeyboardEvent) => set(e, true);
    const ku = (e: KeyboardEvent) => set(e, false);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, []);
  return down;
}

type Shared = {
  active: MutableRefObject<Building[]>;   // bâtiments des quartiers chargés (collisions)
  playerPos: MutableRefObject<THREE.Vector3>;
  debugRef: MutableRefObject<HTMLDivElement | null>;
};

function Player({ shared }: { shared: Shared }) {
  const { debugRef } = shared;
  const group = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(GLB);
  const { actions } = useAnimations(animations, group);
  const keys = useKeys();
  const state = useRef({ pos: new THREE.Vector3(0, 0, 0), vel: new THREE.Vector2(0, 0), vy: 0, grounded: true, yaw: 0, clip: '' });
  const cam = useRef(new THREE.Vector3());

  // Point d'entrée de test uniquement (?test=1) : placer le joueur pour vérifier les collisions.
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('test')) return;
    (window as unknown as { __worldLifeTeleport: (x: number, z: number) => void }).__worldLifeTeleport = (x, z) => {
      state.current.pos.set(x, 0, z);
      state.current.vel.set(0, 0);
    };
  }, []);

  const play = (name: string) => {
    if (state.current.clip === name || !actions[name]) return;
    actions[state.current.clip]?.fadeOut(0.2);
    actions[name]!.reset().fadeIn(0.2).play();
    state.current.clip = name;
  };

  useFrame((rs, dt0) => {
    const dt = Math.min(dt0, 0.05);
    const s = state.current;
    const k = keys.current;
    // direction en axes monde (caméra fixe derrière le joueur, vers -Z)
    let ix = (k.r ? 1 : 0) - (k.l ? 1 : 0);
    let iz = (k.b ? 1 : 0) - (k.f ? 1 : 0);
    const len = Math.hypot(ix, iz) || 1;
    ix /= len; iz /= len;
    const moving = ix !== 0 || iz !== 0;
    const top = k.shift ? RUN : WALK;
    const target = new THREE.Vector2(ix * top, iz * top);
    const rate = moving ? ACCEL : DECEL;
    s.vel.lerp(target, Math.min(1, rate * dt));
    // intégration horizontale + collisions
    const nx = s.pos.x + s.vel.x * dt;
    const nz = s.pos.z + s.vel.y * dt;
    const [cx, cz] = resolveCollision(nx, nz, RADIUS, shared.active.current);
    if (Math.abs(cx - nx) > 1e-4) s.vel.x = 0;
    if (Math.abs(cz - nz) > 1e-4) s.vel.y = 0;
    s.pos.x = cx; s.pos.z = cz;
    // gravité et saut (sol à y = 0)
    if (k.jump && s.grounded) { s.vy = JUMP; s.grounded = false; }
    s.vy -= GRAVITY * dt;
    s.pos.y += s.vy * dt;
    if (s.pos.y <= 0) { s.pos.y = 0; s.vy = 0; s.grounded = true; }
    // rotation vers la direction de marche
    if (moving) s.yaw = Math.atan2(ix, iz);
    if (group.current) {
      group.current.position.copy(s.pos);
      group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, s.yaw, Math.min(1, 10 * dt));
    }
    // animation
    const speed = s.vel.length();
    if (!s.grounded) play('Walk');
    else if (speed > 6.5) play('Run');
    else if (speed > 0.3) play('Walk');
    else play('Idle');
    // caméra troisième personne
    const target3 = new THREE.Vector3(s.pos.x, s.pos.y + 1.6, s.pos.z + 6.5);
    cam.current.lerp(target3, Math.min(1, 6 * dt));
    rs.camera.position.copy(cam.current);
    rs.camera.lookAt(s.pos.x, s.pos.y + 1.2, s.pos.z);
    shared.playerPos.current.copy(s.pos);
    // données lisibles par les tests
    if (debugRef.current) {
      debugRef.current.dataset.px = s.pos.x.toFixed(3);
      debugRef.current.dataset.pz = s.pos.z.toFixed(3);
      debugRef.current.dataset.clip = s.clip;
      debugRef.current.dataset.jump = String(!s.grounded);
    }
  });

  return <primitive ref={group} object={scene} />;
}

function Ground() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[260, 260]} />
      <meshStandardMaterial color="#3b3f44" roughness={0.95} metalness={0} />
    </mesh>
  );
}

function Roads() {
  const items = useMemo(() => {
    const out: ReactElement[] = [];
    for (let i = -4; i <= 4; i++) {
      const p = i * (BLOCK + ROAD);
      out.push(
        <mesh key={`rx${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, p]} receiveShadow>
          <planeGeometry args={[260, ROAD]} />
          <meshStandardMaterial color="#2a2d31" roughness={0.9} />
        </mesh>,
        <mesh key={`rz${i}`} rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[p, 0.02, 0]} receiveShadow>
          <planeGeometry args={[260, ROAD]} />
          <meshStandardMaterial color="#2a2d31" roughness={0.9} />
        </mesh>,
      );
    }
    return out;
  }, []);
  return <>{items}</>;
}

// Véhicule CC0 garé : échelle réelle, posé au sol, ombre portée.
function ParkedCar({ b }: { b: Building }) {
  const v = VEHICLES[b.model!];
  const { scene } = useGLTF(v.url);
  const obj = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return c;
  }, [scene]);
  return (
    <group position={[b.x, 0, b.z]}>
      <primitive object={obj} scale={v.s} position={v.offset} />
    </group>
  );
}

function District({ list }: { list: Building[] }) {
  return (
    <>
      {list.filter((b) => b.model === undefined).map((b, n) => (
        <mesh key={n} position={[b.x, b.h / 2, b.z]} castShadow receiveShadow>
          <boxGeometry args={[BLOCK * 0.8, b.h, BLOCK * 0.8]} />
          <meshStandardMaterial color={new THREE.Color().setHSL(b.hue, 0.15, b.light)} roughness={0.7} metalness={0.05} />
        </mesh>
      ))}
      {list.filter((b) => b.model !== undefined).map((b, n) => <ParkedCar key={`v${n}`} b={b} />)}
    </>
  );
}

// Chargement progressif : un quartier est monté près du joueur, démonté au-delà de UNLOAD_RADIUS.
function Streamer({ shared, all, onChange }: {
  shared: Shared; all: Record<string, Building[]>; onChange: (loaded: string[], current: string | null) => void;
}) {
  const loaded = useRef<Set<string>>(new Set());
  const lastKey = useRef('');
  const timer = useRef(0);
  useFrame((_, dt) => {
    timer.current += dt;
    if (timer.current < 0.25) return; // 4 fois par seconde suffisent
    timer.current = 0;
    const p = shared.playerPos.current;
    for (const d of DISTRICTS) {
      const [cx, cz] = districtCentre(d);
      const dist = Math.hypot(p.x - cx, p.z - cz);
      if (dist < LOAD_RADIUS) loaded.current.add(d.id);
      else if (dist > UNLOAD_RADIUS) loaded.current.delete(d.id);
    }
    const ids = DISTRICTS.filter((d) => loaded.current.has(d.id)).map((d) => d.id);
    shared.active.current = ids.flatMap((id) => all[id]);
    const cur = districtAt(p.x, p.z)?.name ?? null;
    const key = ids.join(',') + '|' + cur;
    if (key !== lastKey.current) {
      lastKey.current = key;
      onChange(ids, cur);
    }
  });
  return null;
}

export default function CityGame() {
  const all = useMemo(() => Object.fromEntries(DISTRICTS.map((d) => [d.id, [...districtBuildings(d), ...districtVehicles(d)]])), []);
  const debugRef = useRef<HTMLDivElement>(null);
  const shared = useRef<Shared>({
    active: { current: [] },
    playerPos: { current: new THREE.Vector3() },
    debugRef,
  });
  // Test uniquement (?test=1) : liste des véhicules (positions réelles) pour vérifier les collisions.
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('test')) return;
    (window as unknown as { __worldLifeVehicles: unknown }).__worldLifeVehicles = DISTRICTS.flatMap((d) =>
      districtVehicles(d).map((v) => ({ x: v.x, z: v.z, hx: v.hx, hz: v.hz, model: VEHICLES[v.model!].id })));
  }, []);
  const [loaded, setLoaded] = useState<string[]>([]);
  const [current, setCurrent] = useState<string | null>(null);
  const onChange = (ids: string[], cur: string | null) => {
    setLoaded(ids);
    setCurrent(cur);
    if (debugRef.current) {
      debugRef.current.dataset.districts = ids.join(',');
      debugRef.current.dataset.current = cur ?? '';
    }
  };
  return (
    <main style={{ position: 'fixed', inset: 0, background: '#0d1117' }}>
      <Canvas shadows dpr={[1, 1.75]} camera={{ position: [0, 3, 8], fov: 50, near: 0.3, far: 900 }} gl={{ antialias: true }}>
        <color attach="background" args={['#9bb7cf']} />
        <fog attach="fog" args={['#9bb7cf', 160, 520]} />
        <hemisphereLight args={['#dfeaff', '#4a4035', 0.7]} />
        <directionalLight position={[80, 120, 40]} intensity={1.6} castShadow shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-120} shadow-camera-right={120} shadow-camera-top={120} shadow-camera-bottom={-120} />
        <Ground />
        <Roads />
        {DISTRICTS.filter((d) => loaded.includes(d.id)).map((d) => (
          <District key={d.id} list={all[d.id]} />
        ))}
        <Streamer shared={shared.current} all={all} onChange={onChange} />
        <Player shared={shared.current} />
      </Canvas>
      <div style={{ position: 'absolute', left: 12, top: 12, color: '#fff', font: '14px system-ui', background: 'rgba(0,0,0,.55)', padding: '8px 12px', borderRadius: 6 }}>
        <strong>WORLD LIFE — Douala (3D, quartiers)</strong><br />
        Quartier : <span data-testid="district">{current ?? 'rue / hors quartier'}</span><br />
        ZQSD / WASD pour marcher, Maj pour courir, Espace pour sauter. Décor de test ; personnage provisoire.
      </div>
      <div ref={debugRef} id="player-debug" data-px="0" data-pz="0" data-clip="" data-jump="false" data-districts="" data-current="" style={{ display: 'none' }} />
    </main>
  );
}
