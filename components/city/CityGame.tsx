'use client';
// Route /city : décor de test, personnage provisoire (GLB Amara) et véhicules CC0 garés, conduisibles.
// À pied : ZQSD / WASD / flèches ; Maj = course ; Espace = saut.
// E (près d'une voiture) : monter / descendre. En voiture : W/Z avance, S freine ou recule, A/Q et D tournent.
// Le saut n'a pas de clip dans le GLB provisoire : il est géré en physique, sans animation.
import { Canvas, useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState, type ReactElement, type MutableRefObject } from 'react';
import * as THREE from 'three';
import {
  BLOCK, ROAD, HALF_BLOCK, DISTRICTS, LOAD_RADIUS, UNLOAD_RADIUS, districtBuildings, districtVehicles, districtCentre, districtAt,
  resolveCollision, type Building,
} from './layout';
import { VEHICLES } from './vehicles';
import { NPCS, nearestNpcId, npcName } from './npcs';
import CityPanels from './CityPanels';
import { commitState, readSession, talkTo, outingWith, acceptBoardMission } from './session';
import type { ActionResult, PlayerState, SocialPersonId } from '@/game/types';
import { stepCar, collideCar, snapYaw, isQuarterTurn, CAR_HALF_WIDTH, CAR_START_YAW, type CarState } from './drive';

const GLB = '/assets/characters/amara/amara_provisoire.glb';
const WALK = 4.2, RUN = 8.5, ACCEL = 9, DECEL = 12, GRAVITY = 26, JUMP = 9, RADIUS = 0.45;
const ENTER_DIST = 3.5; // distance maximale pour monter dans une voiture (m)
const EXIT_SIDE = 2.2; // le piéton descend à gauche de la voiture (m)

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
      if (k === 'e' && v && !e.repeat) down.current.use = true; // action ponctuelle (monter / descendre)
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

type Dropped = { id: string; model: number; x: number; z: number; yaw: number; box: Building };
type Shared = {
  active: MutableRefObject<Building[]>;   // bâtiments et véhicules garés des quartiers chargés
  playerPos: MutableRefObject<THREE.Vector3>;
  debugRef: MutableRefObject<HTMLDivElement | null>;
  speedRef: MutableRefObject<HTMLSpanElement | null>;
  taken: Set<string>;                     // véhicules garés montés (masqués dans les quartiers)
  dropped: Dropped[];                     // véhicules laissés sur place
  seq: number;
  car: { on: boolean; s: CarState; model: number; id: string; bumps: number; hit: boolean };
  carGroup: MutableRefObject<THREE.Group | null>;
  ui: { rerender: () => void; setHint: (t: string) => void; hint: MutableRefObject<string>; openNpc: (id: SocialPersonId) => void };
};

// Obstacles pour les collisions : quartiers chargés (sans les véhicules montés) + véhicules laissés sur place.
function obstacles(shared: Shared): Building[] {
  const out: Building[] = [];
  for (const b of shared.active.current) if (!(b.id && shared.taken.has(b.id))) out.push(b);
  for (const d of shared.dropped) out.push(d.box);
  return out;
}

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

  // Véhicule le plus proche du joueur, garé ou laissé sur place, à portée d'entrée.
  const nearestCar = () => {
    const p = shared.playerPos.current;
    let best: { id: string; model: number; x: number; z: number; yaw: number; from: 'parked' | 'dropped' } | null = null;
    let bestD = ENTER_DIST;
    for (const b of shared.active.current) {
      if (b.model === undefined || !b.id || shared.taken.has(b.id)) continue;
      const d = Math.hypot(b.x - p.x, b.z - p.z);
      if (d < bestD) { bestD = d; best = { id: b.id, model: b.model, x: b.x, z: b.z, yaw: 0, from: 'parked' }; }
    }
    for (const v of shared.dropped) {
      const d = Math.hypot(v.x - p.x, v.z - p.z);
      if (d < bestD) { bestD = d; best = { id: v.id, model: v.model, x: v.x, z: v.z, yaw: v.yaw, from: 'dropped' }; }
    }
    return best;
  };

  const enterCar = (c: NonNullable<ReturnType<typeof nearestCar>>) => {
    if (c.from === 'parked') shared.taken.add(c.id);
    else shared.dropped = shared.dropped.filter((d) => d.id !== c.id);
    shared.car = {
      on: true, s: { x: c.x, z: c.z, yaw: c.from === 'parked' ? CAR_START_YAW : c.yaw, v: 0 },
      model: c.model, id: c.id, bumps: 0, hit: false,
    };
    shared.ui.rerender();
  };

  // Descente : la voiture reste sur place (orientation ramenée au quart de tour), le piéton sort à gauche.
  const exitCar = () => {
    const c = shared.car;
    const yaw = snapYaw(c.s.yaw);
    const spec = VEHICLES[c.model];
    const q = isQuarterTurn(c.s.yaw);
    const hx = q ? spec.hz : spec.hx, hz = q ? spec.hx : spec.hz;
    shared.seq += 1;
    const id = `drop-${shared.seq}`;
    const box: Building = { district: 'rue', x: c.s.x, z: c.s.z, h: spec.h, hue: 0, light: 0, model: c.model, hx, hz, id };
    shared.dropped = [...shared.dropped, { id, model: c.model, x: c.s.x, z: c.s.z, yaw, box }];
    const rx = -Math.cos(c.s.yaw), rz = Math.sin(c.s.yaw); // droite du conducteur : à gauche de la voiture
    const s = state.current;
    s.pos.set(c.s.x - rx * EXIT_SIDE, 0, c.s.z - rz * EXIT_SIDE);
    s.vel.set(0, 0);
    s.vy = 0; s.grounded = true;
    shared.car = { ...c, on: false, hit: false };
    shared.ui.rerender();
  };

  const walkFrame = (rs: { camera: THREE.Camera }, dt: number, k: Record<string, boolean>) => {
    const s = state.current;
    if (group.current) group.current.visible = true;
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
    const [cx, cz] = resolveCollision(nx, nz, RADIUS, obstacles(shared));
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
    // Course : clip Walk accéléré. Le clip Run du GLB provisoire a les bras mal posés ; à remplacer par le vrai modèle.
    const speed = s.vel.length();
    if (!s.grounded || speed > 0.3) {
      play('Walk');
      if (actions['Walk']) actions['Walk'].timeScale = speed > 6.5 ? 1.7 : Math.max(0.6, Math.min(1.2, speed / WALK));
    } else play('Idle');
    // caméra troisième personne
    const target3 = new THREE.Vector3(s.pos.x, s.pos.y + 1.6, s.pos.z + 6.5);
    cam.current.lerp(target3, Math.min(1, 6 * dt));
    rs.camera.position.copy(cam.current);
    (rs.camera as THREE.Camera).lookAt(s.pos.x, s.pos.y + 1.2, s.pos.z);
    shared.playerPos.current.copy(s.pos);
    if (debugRef.current) {
      debugRef.current.dataset.mode = 'walk';
      debugRef.current.dataset.px = s.pos.x.toFixed(3);
      debugRef.current.dataset.pz = s.pos.z.toFixed(3);
      debugRef.current.dataset.clip = s.clip;
      debugRef.current.dataset.jump = String(!s.grounded);
    }
  };

  const driveFrame = (rs: { camera: THREE.Camera }, dt: number, k: Record<string, boolean>) => {
    const c = shared.car;
    if (group.current) group.current.visible = false;
    const steer = (k.l ? 1 : 0) - (k.r ? 1 : 0);
    const throttle = (k.f ? 1 : 0) - (k.b ? 1 : 0);
    const next = stepCar(c.s, { throttle, steer }, dt);
    const col = collideCar(next.x, next.z, next.yaw, VEHICLES[c.model].hz, obstacles(shared));
    if (col.hit && !c.hit) c.bumps += 1;
    c.hit = col.hit;
    c.s = { x: col.x, z: col.z, yaw: next.yaw, v: col.hit ? 0 : next.v };
    const cs = c.s;
    const g = shared.carGroup.current;
    if (g) { g.position.set(cs.x, 0, cs.z); g.rotation.y = cs.yaw; }
    shared.playerPos.current.set(cs.x, 0, cs.z);
    // caméra derrière la voiture
    const fx = Math.sin(cs.yaw), fz = Math.cos(cs.yaw);
    const target3 = new THREE.Vector3(cs.x - fx * 7.5, 3.2, cs.z - fz * 7.5);
    cam.current.lerp(target3, Math.min(1, 6 * dt));
    rs.camera.position.copy(cam.current);
    (rs.camera as THREE.Camera).lookAt(cs.x, 1.2, cs.z);
    if (shared.speedRef.current) shared.speedRef.current.textContent = `Vitesse : ${Math.round(Math.abs(cs.v) * 3.6)} km/h`;
    if (debugRef.current) {
      debugRef.current.dataset.mode = 'drive';
      debugRef.current.dataset.cx = cs.x.toFixed(3);
      debugRef.current.dataset.cz = cs.z.toFixed(3);
      debugRef.current.dataset.yaw = cs.yaw.toFixed(3);
      debugRef.current.dataset.speed = cs.v.toFixed(3);
      debugRef.current.dataset.bumps = String(c.bumps);
    }
  };

  useFrame((rs, dt0) => {
    const dt = Math.min(dt0, 0.05);
    const k = keys.current;
    if (k.use) {
      k.use = false;
      if (shared.car.on) exitCar();
      else {
        const c = nearestCar();
        if (c) enterCar(c);
        else {
          const n = nearestNpcId(shared.playerPos.current.x, shared.playerPos.current.z);
          if (n) shared.ui.openNpc(n);
        }
      }
    }
    if (shared.car.on) driveFrame(rs, dt, k);
    else walkFrame(rs, dt, k);
    // indication contextuelle (changée seulement si le texte change)
    const npcHere = shared.car.on ? null : nearestNpcId(shared.playerPos.current.x, shared.playerPos.current.z);
    const hint = shared.car.on ? 'E : descendre de la voiture'
      : nearestCar() ? 'E : monter dans la voiture'
      : npcHere ? `E : parler à ${npcName(npcHere)}` : '';
    if (hint !== shared.ui.hint.current) { shared.ui.hint.current = hint; shared.ui.setHint(hint); }
    if (debugRef.current) {
      debugRef.current.dataset.hint = hint;
      debugRef.current.dataset.dropped = String(shared.dropped.length);
    }
  });

  return <primitive ref={group} object={scene} />;
}

// Véhicule CC0 : échelle réelle, posé au sol, ombre portée. Le modèle est cloné à chaque instance.
function CarMesh({ model, x, z, yaw, groupRef }: {
  model: number; x: number; z: number; yaw: number; groupRef?: MutableRefObject<THREE.Group | null>;
}) {
  const v = VEHICLES[model];
  const { scene } = useGLTF(v.url);
  const obj = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return c;
  }, [scene]);
  return (
    <group ref={groupRef} position={[x, 0, z]} rotation={[0, yaw, 0]}>
      <primitive object={obj} scale={v.s} position={v.offset} />
    </group>
  );
}

function Npc({ x, z, color }: { x: number; z: number; color: string }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.6, 0]} castShadow>
        <capsuleGeometry args={[0.3, 0.9, 4, 8]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.5, 0]} castShadow>
        <sphereGeometry args={[0.22, 12, 10]} />
        <meshStandardMaterial color="#c68642" roughness={0.7} />
      </mesh>
    </group>
  );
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

function District({ list, taken }: { list: Building[]; taken: Set<string> }) {
  return (
    <>
      {list.filter((b) => b.model === undefined).map((b, n) => (
        <mesh key={n} position={[b.x, b.h / 2, b.z]} castShadow receiveShadow>
          <boxGeometry args={[BLOCK * 0.8, b.h, BLOCK * 0.8]} />
          <meshStandardMaterial color={new THREE.Color().setHSL(b.hue, 0.15, b.light)} roughness={0.7} metalness={0.05} />
        </mesh>
      ))}
      {list.filter((b) => b.model !== undefined && !(b.id && taken.has(b.id))).map((b, n) => (
        <CarMesh key={`v${n}`} model={b.model!} x={b.x} z={b.z} yaw={0} />
      ))}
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
  const speedRef = useRef<HTMLSpanElement>(null);
  const [, setTick] = useState(0);
  const [hint, setHint] = useState('');
  const [session, setSession] = useState<PlayerState | null | undefined>(undefined); // undefined : pas encore lu
  const [board, setBoard] = useState(false);
  const [npc, setNpc] = useState<SocialPersonId | null>(null);
  const [message, setMessage] = useState('');
  const shared = useRef<Shared>({
    active: { current: [] },
    playerPos: { current: new THREE.Vector3() },
    debugRef,
    speedRef,
    taken: new Set<string>(),
    dropped: [],
    seq: 0,
    car: { on: false, s: { x: 0, z: 0, yaw: 0, v: 0 }, model: 0, id: '', bumps: 0, hit: false },
    carGroup: { current: null },
    ui: { rerender: () => setTick((t) => t + 1), setHint, hint: { current: '' }, openNpc: (id) => setNpc(id) },
  });
  // Test uniquement (?test=1) : véhicules garés et boîtes de bâtiments, pour vérifier les collisions.
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('test')) return;
    const w = window as unknown as Record<string, unknown>;
    w.__worldLifeVehicles = DISTRICTS.flatMap((d) =>
      districtVehicles(d).map((v) => ({ id: v.id, x: v.x, z: v.z, hx: v.hx, hz: v.hz, model: VEHICLES[v.model!].id })));
    w.__worldLifeBoxes = DISTRICTS.flatMap((d) => districtBuildings(d).map((b) => ({ x: b.x, z: b.z, hx: HALF_BLOCK, hz: HALF_BLOCK })));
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
  const sh = shared.current;
  // Sauvegarde de /city : lecture au montage, puis chaque action passe par commitState.
  useEffect(() => { setSession(readSession()); }, []);
  // J : tableau des missions.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'j' && !e.repeat) setBoard((b) => !b);
      if (e.key === 'Escape') { setBoard(false); setNpc(null); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const apply = (result: ActionResult) => {
    if (!result.ok) { setMessage(result.message); return; }
    const c = commitState(result.state);
    setSession(c.state);
    setMessage([result.message, c.message].filter(Boolean).join(' · '));
  };
  const talk = (p: SocialPersonId) => { if (session) apply(talkTo(session, p)); };
  const outing = (p: SocialPersonId) => { if (session) apply(outingWith(session, p)); };
  const start = (id: string) => { if (session) apply(acceptBoardMission(session, id)); };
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
          <District key={d.id} list={all[d.id]} taken={sh.taken} />
        ))}
        {sh.car.on && (
          <CarMesh model={sh.car.model} x={sh.car.s.x} z={sh.car.s.z} yaw={sh.car.s.yaw} groupRef={sh.carGroup} />
        )}
        {sh.dropped.map((d) => <CarMesh key={d.id} model={d.model} x={d.x} z={d.z} yaw={d.yaw} />)}
        {NPCS.map((n) => <Npc key={n.id} x={n.x} z={n.z} color={n.color} />)}
        <Streamer shared={sh} all={all} onChange={onChange} />
        <Player shared={sh} />
      </Canvas>
      <div style={{ position: 'absolute', left: 12, top: 12, color: '#fff', font: '14px system-ui', background: 'rgba(0,0,0,.55)', padding: '8px 12px', borderRadius: 6 }}>
        <strong>WORLD LIFE — Douala (3D, quartiers)</strong><br />
        Quartier : <span data-testid="district">{current ?? 'rue / hors quartier'}</span><br />
        {hint && <><span data-testid="hint">{hint}</span><br /></>}
        <span ref={speedRef} data-testid="speed" /><br />
        Clavier : ZQSD / WASD, Maj, Espace, E (parler, monter), J (missions). Téléphone : boutons à l’écran. Décor de test ; personnage provisoire.
      </div>
      <CityPanels
        session={session} board={board} npc={npc} message={message}
        onCloseBoard={() => setBoard(false)} onStart={start}
        onCloseNpc={() => setNpc(null)} onTalk={talk} onOuting={outing}
        hint={hint}
      />
      <div ref={debugRef} id="player-debug" data-px="0" data-pz="0" data-clip="" data-jump="false" data-districts="" data-current="" data-mode="walk" data-hint="" data-dropped="0" style={{ display: 'none' }} />
    </main>
  );
}
