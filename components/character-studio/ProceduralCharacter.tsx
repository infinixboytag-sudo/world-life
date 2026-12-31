'use client';
// Personnage PROVISOIRE en style PS2 : figure low-poly construite dans le code,
// squelette articulé (groupes), animations calculées chaque image.
// Les noms suivent la convention du GLB (Body, Hair_*, Eyes_*, Outfit_<Tenue>_*, Acc_*)
// pour que le studio fonctionne pareil quand le vrai modèle arrivera.
import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { CHARACTERS, type CharacterDef, type Slot } from './characters';

export const SLOT_PREFIX: Record<Slot, string> = {
  Casual: 'Outfit_Casual_',
  Professionnelle: 'Outfit_Pro_',
  Voyage: 'Outfit_Travel_',
};
export const CLIPS = ['Idle', 'Walk', 'Run', 'Turn', 'Talk', 'Dance', 'Sit', 'Phone'] as const;
export type Clip = (typeof CLIPS)[number];

type Pose = {
  hipY: number; rootY: number; spineX: number; headX: number; headY: number;
  armLx: number; armLz: number; armRx: number; armRz: number; elbowL: number; elbowR: number;
  legLx: number; legRx: number; kneeL: number; kneeR: number;
};
const REST: Pose = {
  hipY: 0, rootY: 0, spineX: 0, headX: 0, headY: 0,
  armLx: 0, armLz: -0.08, armRx: 0, armRz: 0.08, elbowL: 0.1, elbowR: 0.1,
  legLx: 0, legRx: 0, kneeL: 0, kneeR: 0,
};

// Angles en radians. Rotation x négative = membre vers l'avant.
const POSES: Record<Clip, (t: number) => Pose> = {
  Idle: t => ({ ...REST, spineX: 0.02 * Math.sin(t * 2), headY: 0.05 * Math.sin(t * 0.7) }),
  Walk: t => {
    const s = Math.sin(t * 4.2);
    return { ...REST, hipY: 0.02 * Math.abs(Math.cos(t * 4.2)), spineX: 0.03,
      legLx: 0.5 * s, legRx: -0.5 * s, kneeL: Math.max(0, -s) * 0.8, kneeR: Math.max(0, s) * 0.8,
      armLx: -0.4 * s, armRx: 0.4 * s, elbowL: 0.3, elbowR: 0.3 };
  },
  Run: t => {
    const s = Math.sin(t * 8);
    return { ...REST, hipY: 0.04 * Math.abs(Math.cos(t * 8)), spineX: 0.25,
      legLx: 0.9 * s, legRx: -0.9 * s, kneeL: Math.max(0, -s) * 1.5, kneeR: Math.max(0, s) * 1.5,
      armLx: -0.9 * s, armRx: 0.9 * s, elbowL: 1.4, elbowR: 1.4 };
  },
  Turn: t => {
    const s = Math.sin(t * 1.5);
    return { ...REST, rootY: 0.7 * s, armLx: 0.05 * s, armRx: -0.05 * s,
      legLx: 0.08 * Math.sin(t * 3), legRx: -0.08 * Math.sin(t * 3) };
  },
  Talk: t => ({ ...REST, headX: 0.04 * Math.sin(t * 5), headY: 0.12 * Math.sin(t * 1.3),
    armRx: -0.6 + 0.25 * Math.sin(t * 4), elbowR: 0.9 + 0.3 * Math.sin(t * 4 + 1) }),
  Dance: t => ({ ...REST, rootY: 0.5 * Math.sin(t * 2.5), hipY: 0.04 * Math.abs(Math.sin(t * 5)),
    armLx: -2.2 + 0.3 * Math.sin(t * 5), armRx: -2.2 - 0.3 * Math.sin(t * 5),
    armLz: -0.4, armRz: 0.4, legLx: 0.1 * Math.sin(t * 5), legRx: -0.1 * Math.sin(t * 5),
    kneeL: 0.2, kneeR: 0.2, headY: 0.2 * Math.sin(t * 2.5) }),
  Sit: () => ({ ...REST, hipY: -0.42, spineX: 0.05, legLx: -1.5, legRx: -1.5, kneeL: 1.5, kneeR: 1.5,
    armLx: -0.6, armRx: -0.6, elbowL: 0.8, elbowR: 0.8 }),
  Phone: t => ({ ...REST, headX: 0.12, headY: 0.1 * Math.sin(t * 0.8), armRx: -1.3, armRz: 0.3,
    elbowR: 2.2, armLx: -0.2, elbowL: 0.3 }),
};

// Pièces géométriques (réutilisables)
type BoxProps = { name?: string; s: [number, number, number]; p?: [number, number, number]; c: string };
function B({ name, s, p = [0, 0, 0], c }: BoxProps) {
  return (
    <mesh name={name} position={p}>
      <boxGeometry args={s} />
      <meshLambertMaterial color={c} flatShading />
    </mesh>
  );
}
function S({ name, r, p = [0, 0, 0], c, seg = 6 }: { name?: string; r: number; p?: [number, number, number]; c: string; seg?: number }) {
  return (
    <mesh name={name} position={p}>
      <sphereGeometry args={[r, seg, seg - 2]} />
      <meshLambertMaterial color={c} flatShading />
    </mesh>
  );
}
function T({ name, r, tube, p = [0, 0, 0], rot = [0, 0, 0], c }: { name?: string; r: number; tube: number; p?: [number, number, number]; rot?: [number, number, number]; c: string }) {
  return (
    <mesh name={name} position={p} rotation={rot}>
      <torusGeometry args={[r, tube, 4, 10]} />
      <meshLambertMaterial color={c} flatShading />
    </mesh>
  );
}

function Hair({ c, style }: { c: string; style: CharacterDef['hairStyle'] }) {
  if (style === 'updo')
    return (
      <group name="Hair_Updo">
        <S r={0.1} p={[0, 0.2, -0.07]} c={c} />
        <S r={0.085} p={[0, 0.24, -0.02]} c={c} />
        <B s={[0.26, 0.05, 0.22]} p={[0, 0.2, 0]} c={c} />
      </group>
    );
  if (style === 'twists')
    return (
      <group name="Hair_Twists">
        {Array.from({ length: 9 }, (_, i) => {
          const a = (i / 9) * Math.PI * 2;
          return <S key={i} r={0.035} p={[Math.cos(a) * 0.08, 0.2 + (i % 2) * 0.02, Math.sin(a) * 0.08]} c={c} seg={5} />;
        })}
      </group>
    );
  return (
    <group name="Hair_Slick">
      <B s={[0.26, 0.05, 0.22]} p={[0, 0.235, -0.03]} c={c} />
      <B s={[0.26, 0.12, 0.1]} p={[0, 0.17, -0.11]} c={c} />
    </group>
  );
}

function Earrings({ color }: { color?: string }) {
  if (!color) return null;
  return (
    <group name="Acc_Earrings">
      <S r={0.02} p={[-0.13, 0.13, 0]} c={color} seg={4} />
      <S r={0.02} p={[0.13, 0.13, 0]} c={color} seg={4} />
    </group>
  );
}

// Bracelet au poignet gauche, montre au poignet droit.
function Wrist({ items, side }: { items: CharacterDef['accessories']; side: 'L' | 'R' }) {
  const bracelet = items.find(a => a.name === 'Acc_Bracelet')?.color;
  const watch = items.find(a => a.name === 'Acc_Watch')?.color;
  return (
    <>
      {bracelet && side === 'L' && <T name="Acc_Bracelet" r={0.045} tube={0.013} p={[0, -0.2, 0]} rot={[Math.PI / 2, 0, 0]} c={bracelet} />}
      {watch && side === 'R' && <B name="Acc_Watch" s={[0.085, 0.05, 0.085]} p={[0, -0.22, 0]} c={watch} />}
    </>
  );
}

function Accessories({ items }: { items: CharacterDef['accessories'] }) {
  const get = (n: string) => items.find(a => a.name === n)?.color;
  const necklace = get('Acc_Necklace'), bag = get('Acc_Bag'), tie = get('Acc_Tie');
  return (
    <>
      {necklace && <T name="Acc_Necklace" r={0.09} tube={0.012} p={[0, 0.46, 0.08]} rot={[Math.PI / 2, 0, 0]} c={necklace} />}
      {bag && <B name="Acc_Bag" s={[0.05, 0.55, 0.02]} p={[0.02, 0.22, 0.11]} c={bag} />}
      {tie && <B name="Acc_Tie" s={[0.05, 0.3, 0.02]} p={[0, 0.2, 0.1]} c={tie} />}
    </>
  );
}

type Props = {
  character: CharacterDef;
  onReady: (clips: string[], accessories: string[]) => void;
  clip: Clip;
  slot: Slot;
  hidden: string[];
};

export default function ProceduralCharacter({ character: ch, onReady, clip, slot, hidden }: Props) {
  const root = useRef<Group>(null), hips = useRef<Group>(null), spine = useRef<Group>(null), head = useRef<Group>(null);
  const armL = useRef<Group>(null), armR = useRef<Group>(null), foreL = useRef<Group>(null), foreR = useRef<Group>(null);
  const legL = useRef<Group>(null), legR = useRef<Group>(null), kneeL = useRef<Group>(null), kneeR = useRef<Group>(null);
  const cur = useRef<Pose>({ ...REST });
  const clipRef = useRef<Clip>(clip);
  useEffect(() => { clipRef.current = clip; }, [clip]);

  useFrame((state, dt) => {
    const target = POSES[clipRef.current](state.clock.elapsedTime);
    const k = 1 - Math.exp(-dt * 10);
    const c = cur.current;
    (Object.keys(target) as (keyof Pose)[]).forEach(key => { c[key] += (target[key] - c[key]) * k; });
    if (root.current) root.current.rotation.y = c.rootY;
    if (hips.current) hips.current.position.y = 0.95 + c.hipY;
    if (spine.current) spine.current.rotation.x = c.spineX;
    if (head.current) { head.current.rotation.x = c.headX; head.current.rotation.y = c.headY; }
    if (armL.current) { armL.current.rotation.x = c.armLx; armL.current.rotation.z = c.armLz; }
    if (armR.current) { armR.current.rotation.x = c.armRx; armR.current.rotation.z = c.armRz; }
    if (foreL.current) foreL.current.rotation.x = c.elbowL;
    if (foreR.current) foreR.current.rotation.x = c.elbowR;
    if (legL.current) legL.current.rotation.x = c.legLx;
    if (legR.current) legR.current.rotation.x = c.legRx;
    if (kneeL.current) kneeL.current.rotation.x = c.kneeL;
    if (kneeR.current) kneeR.current.rotation.x = c.kneeR;
  });

  // Visibilité des tenues et accessoires, même logique que le GLB.
  useEffect(() => {
    root.current?.traverse(o => {
      if (o.name.startsWith('Outfit_')) o.visible = o.name.startsWith(SLOT_PREFIX[slot]);
      if (o.name.startsWith('Acc_')) o.visible = !hidden.includes(o.name);
    });
  }, [slot, hidden, ch]);

  useEffect(() => {
    const acc: string[] = [];
    root.current?.traverse(o => { if (o.name.startsWith('Acc_') && !acc.includes(o.name)) acc.push(o.name); });
    onReady([...CLIPS], acc);
  }, [ch, onReady]);

  const skin = ch.skin;
  const hairC = ch.hair;
  const out = (s: Slot) => ch.outfits[s];
  return (
    <group ref={root}>
      <group ref={hips} position={[0, 0.95, 0]}>
        <B name="Body_Pelvis" s={[0.3, 0.14, 0.18]} c={skin} />
        {SLOTS_LIST.map(s => (
          <B key={s + 'pelvis'} name={`${SLOT_PREFIX[s]}Pelvis`} s={[0.33, 0.15, 0.2]} c={out(s).pants} />
        ))}

        <group ref={spine} position={[0, 0.07, 0]}>
          <B name="Body_Torso" s={[0.3, 0.3, 0.17]} p={[0, 0.2, 0]} c={skin} />
          {SLOTS_LIST.map(s => (
            <group key={s + 'top'}>
              <B name={`${SLOT_PREFIX[s]}Top`} s={[0.32, 0.32, 0.19]} p={[0, 0.2, 0]} c={out(s).top} />
              {out(s).layer && (
                <B name={`${SLOT_PREFIX[s]}Layer`} s={[0.37, 0.36, 0.23]} p={[0, 0.2, 0]} c={out(s).layer!.color} />
              )}
            </group>
          ))}

          <group ref={head} position={[0, 0.4, 0]}>
            <S name="Body_Head" r={0.13} p={[0, 0.13, 0]} c={skin} seg={8} />
            {ch.beard && <B name="Body_Beard" s={[0.13, 0.07, 0.1]} p={[0, 0.04, 0.07]} c={hairC} />}
            <B name="Eyes_L" s={[0.025, 0.02, 0.02]} p={[-0.05, 0.14, 0.12]} c="#1a1a1a" />
            <B name="Eyes_R" s={[0.025, 0.02, 0.02]} p={[0.05, 0.14, 0.12]} c="#1a1a1a" />
            <Hair c={hairC} style={ch.hairStyle} />
            <Earrings color={ch.accessories.find(a => a.name === 'Acc_Earrings')?.color} />
          </group>

          <group ref={armL} position={[-0.22, 0.31, 0]}>
            <B name="Body_UpperArm_L" s={[0.09, 0.28, 0.09]} p={[0, -0.14, 0]} c={skin} />
            {SLOTS_LIST.map(s => out(s).layer?.sleeves && (
              <B key={s + 'sl'} name={`${SLOT_PREFIX[s]}SleeveL`} s={[0.11, 0.3, 0.11]} p={[0, -0.14, 0]} c={out(s).layer!.color} />
            ))}
            <group ref={foreL} position={[0, -0.28, 0]}>
              <B name="Body_Forearm_L" s={[0.08, 0.26, 0.08]} p={[0, -0.13, 0]} c={skin} />
              <B name="Body_Hand_L" s={[0.08, 0.09, 0.08]} p={[0, -0.27, 0]} c={skin} />
              <Wrist items={ch.accessories} side="L" />
            </group>
          </group>

          <group ref={armR} position={[0.22, 0.31, 0]}>
            <B name="Body_UpperArm_R" s={[0.09, 0.28, 0.09]} p={[0, -0.14, 0]} c={skin} />
            {SLOTS_LIST.map(s => out(s).layer?.sleeves && (
              <B key={s + 'sr'} name={`${SLOT_PREFIX[s]}SleeveR`} s={[0.11, 0.3, 0.11]} p={[0, -0.14, 0]} c={out(s).layer!.color} />
            ))}
            <group ref={foreR} position={[0, -0.28, 0]}>
              <B name="Body_Forearm_R" s={[0.08, 0.26, 0.08]} p={[0, -0.13, 0]} c={skin} />
              <B name="Body_Hand_R" s={[0.08, 0.09, 0.08]} p={[0, -0.27, 0]} c={skin} />
              <Wrist items={ch.accessories} side="R" />
            </group>
          </group>

          <Accessories items={ch.accessories} />
        </group>

        <group ref={legL} position={[-0.09, -0.06, 0]}>
          <B name="Body_Thigh_L" s={[0.13, 0.42, 0.13]} p={[0, -0.21, 0]} c={skin} />
          {SLOTS_LIST.map(s => (
            <B key={s + 'tl'} name={`${SLOT_PREFIX[s]}PantsL`} s={[0.15, 0.43, 0.15]} p={[0, -0.21, 0]} c={out(s).pants} />
          ))}
          <group ref={kneeL} position={[0, -0.42, 0]}>
            <B name="Body_Shin_L" s={[0.12, 0.4, 0.12]} p={[0, -0.2, 0]} c={skin} />
            {SLOTS_LIST.map(s => (
              <group key={s + 'kl'}>
                <B name={`${SLOT_PREFIX[s]}ShinL`} s={[0.14, 0.41, 0.14]} p={[0, -0.2, 0]} c={out(s).pants} />
                <B name={`${SLOT_PREFIX[s]}ShoeL`} s={[0.14, 0.1, 0.26]} p={[0, -0.4, 0.05]} c={out(s).shoes} />
              </group>
            ))}
            <B name="Body_Foot_L" s={[0.13, 0.08, 0.24]} p={[0, -0.4, 0.05]} c="#222222" />
          </group>
        </group>

        <group ref={legR} position={[0.09, -0.06, 0]}>
          <B name="Body_Thigh_R" s={[0.13, 0.42, 0.13]} p={[0, -0.21, 0]} c={skin} />
          {SLOTS_LIST.map(s => (
            <B key={s + 'tr'} name={`${SLOT_PREFIX[s]}PantsR`} s={[0.15, 0.43, 0.15]} p={[0, -0.21, 0]} c={out(s).pants} />
          ))}
          <group ref={kneeR} position={[0, -0.42, 0]}>
            <B name="Body_Shin_R" s={[0.12, 0.4, 0.12]} p={[0, -0.2, 0]} c={skin} />
            {SLOTS_LIST.map(s => (
              <group key={s + 'kr'}>
                <B name={`${SLOT_PREFIX[s]}ShinR`} s={[0.14, 0.41, 0.14]} p={[0, -0.2, 0]} c={out(s).pants} />
                <B name={`${SLOT_PREFIX[s]}ShoeR`} s={[0.14, 0.1, 0.26]} p={[0, -0.4, 0.05]} c={out(s).shoes} />
              </group>
            ))}
            <B name="Body_Foot_R" s={[0.13, 0.08, 0.24]} p={[0, -0.4, 0.05]} c="#222222" />
          </group>
        </group>
      </group>
    </group>
  );
}

const SLOTS_LIST: Slot[] = ['Casual', 'Professionnelle', 'Voyage'];
