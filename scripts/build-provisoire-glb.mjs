// Génère public/assets/characters/amara/amara_provisoire.glb à partir du personnage PS2 du code.
// ATTENTION : ce fichier N'EST PAS le design final d'Amara. Il sert à tester la chaîne
// (validateur, clips, tenues, studio). Ne pas le renommer en amara.glb.
// Usage : node scripts/build-provisoire-glb.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// GLTFExporter lit les Blob avec FileReader (absent de Node) : petit équivalent.
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class {
    done(v) { this.result = v; this.onloadend?.({ target: this }); this.onload?.({ target: this }); }
    readAsArrayBuffer(b) { b.arrayBuffer().then(buf => this.done(buf)); }
    readAsDataURL(b) { b.arrayBuffer().then(buf => this.done(`data:${b.type || 'application/octet-stream'};base64,${Buffer.from(buf).toString('base64')}`)); }
  };
}

const OUT = 'public/assets/characters/amara/amara_provisoire.glb';

// Données d'Amara (miroir de components/character-studio/characters.ts)
const AMARA = {
  skin: '#8a5a3c', hair: '#2a1a12', hairStyle: 'updo', beard: false,
  outfits: {
    Casual: { prefix: 'Outfit_Casual_', top: '#e8dcc8', pants: '#2f4a6b', shoes: '#f2f2f2' },
    Professionnelle: { prefix: 'Outfit_Pro_', top: '#f4f1ea', layer: { color: '#3b2a20', sleeves: true }, pants: '#1e1e1e', shoes: '#111111' },
    Voyage: { prefix: 'Outfit_Travel_', top: '#6b4a33', layer: { color: '#b5562c', sleeves: false }, pants: '#4b5636', shoes: '#6b3f22' },
  },
  accessories: { Acc_Earrings: '#c9a24a', Acc_Bracelet: '#a0522d' },
};

// Poses (miroir de POSES dans ProceduralCharacter.tsx)
const REST = { hipY: 0, rootY: 0, spineX: 0, headX: 0, headY: 0, armLx: 0, armLz: -0.08, armRx: 0, armRz: 0.08, elbowL: 0.1, elbowR: 0.1, legLx: 0, legRx: 0, kneeL: 0, kneeR: 0 };
const POSES = {
  Idle: t => ({ ...REST, spineX: 0.02 * Math.sin(t * 2), headY: 0.05 * Math.sin(t * 0.7) }),
  Walk: t => { const s = Math.sin(t * 4.2); return { ...REST, hipY: 0.02 * Math.abs(Math.cos(t * 4.2)), spineX: 0.03, legLx: 0.5 * s, legRx: -0.5 * s, kneeL: Math.max(0, -s) * 0.8, kneeR: Math.max(0, s) * 0.8, armLx: -0.4 * s, armRx: 0.4 * s, elbowL: 0.3, elbowR: 0.3 }; },
  Run: t => { const s = Math.sin(t * 8); return { ...REST, hipY: 0.04 * Math.abs(Math.cos(t * 8)), spineX: 0.25, legLx: 0.9 * s, legRx: -0.9 * s, kneeL: Math.max(0, -s) * 1.5, kneeR: Math.max(0, s) * 1.5, armLx: -0.9 * s, armRx: 0.9 * s, elbowL: 1.4, elbowR: 1.4 }; },
  Turn: t => { const s = Math.sin(t * 1.5); return { ...REST, rootY: 0.7 * s, armLx: 0.05 * s, armRx: -0.05 * s, legLx: 0.08 * Math.sin(t * 3), legRx: -0.08 * Math.sin(t * 3) }; },
  Talk: t => ({ ...REST, headX: 0.04 * Math.sin(t * 5), headY: 0.12 * Math.sin(t * 1.3), armRx: -0.6 + 0.25 * Math.sin(t * 4), elbowR: 0.9 + 0.3 * Math.sin(t * 4 + 1) }),
  Dance: t => ({ ...REST, rootY: 0.5 * Math.sin(t * 2.5), hipY: 0.04 * Math.abs(Math.sin(t * 5)), armLx: -2.2 + 0.3 * Math.sin(t * 5), armRx: -2.2 - 0.3 * Math.sin(t * 5), armLz: -0.4, armRz: 0.4, legLx: 0.1 * Math.sin(t * 5), legRx: -0.1 * Math.sin(t * 5), kneeL: 0.2, kneeR: 0.2, headY: 0.2 * Math.sin(t * 2.5) }),
  Sit: () => ({ ...REST, hipY: -0.42, spineX: 0.05, legLx: -1.5, legRx: -1.5, kneeL: 1.5, kneeR: 1.5, armLx: -0.6, armRx: -0.6, elbowL: 0.8, elbowR: 0.8 }),
  Phone: t => ({ ...REST, headX: 0.12, headY: 0.1 * Math.sin(t * 0.8), armRx: -1.3, armRz: 0.3, elbowR: 2.2, armLx: -0.2, elbowL: 0.3 }),
};

// ---- Squelette (positions de repos, identiques au composant) ----
const bones = {};
const root = new THREE.Object3D();
root.name = 'Amara_provisoire';
function bone(name, parent, [x, y, z]) {
  const b = new THREE.Bone();
  b.name = name;
  b.position.set(x, y, z);
  parent.add(b);
  bones[name] = b;
  return b;
}
const hips = bone('Hips', root, [0, 0.95, 0]);
const spine = bone('Spine', hips, [0, 0.07, 0]);
const neck = bone('Neck', spine, [0, 0.4, 0]);
const head = bone('Head', neck, [0, 0, 0]);
for (const [side, sx] of [['Left', -1], ['Right', 1]]) {
  const sh = bone(`${side}Shoulder`, spine, [sx * 0.22, 0.31, 0]);
  const arm = bone(`${side}Arm`, sh, [0, 0, 0]);
  const fore = bone(`${side}ForeArm`, arm, [0, -0.28, 0]);
  bone(`${side}Hand`, fore, [0, -0.27, 0]);
  const leg = bone(`${side}UpLeg`, hips, [sx * 0.09, -0.06, 0]);
  const knee = bone(`${side}Leg`, leg, [0, -0.42, 0]);
  bone(`${side}Foot`, knee, [0, -0.4, 0.05]);
}

// ---- Pièces (géométrie + couleur + os lié) ----
const parts = [];
function part(bone, name, size, pos, color) {
  parts.push({ bone, name, geo: new THREE.BoxGeometry(...size).translate(...pos), color });
}
function sphere(bone, name, r, pos, color, seg = 6) {
  parts.push({ bone, name, geo: new THREE.SphereGeometry(r, seg, seg - 2).translate(...pos), color });
}
function torus(bone, name, r, tube, pos, rotX, color) {
  parts.push({ bone, name, geo: new THREE.TorusGeometry(r, tube, 4, 10).rotateX(rotX).translate(...pos), color });
}

const SKIN = AMARA.skin;
part(hips, 'Body_Pelvis', [0.3, 0.14, 0.18], [0, 0, 0], SKIN);
part(spine, 'Body_Torso', [0.3, 0.3, 0.17], [0, 0.2, 0], SKIN);
for (const [slot, o] of Object.entries(AMARA.outfits)) {
  part(hips, `${o.prefix}Pelvis`, [0.33, 0.15, 0.2], [0, 0, 0], o.pants);
  part(spine, `${o.prefix}Top`, [0.32, 0.32, 0.19], [0, 0.2, 0], o.top);
  if (o.layer) part(spine, `${o.prefix}Layer`, [0.37, 0.36, 0.23], [0, 0.2, 0], o.layer.color);
  for (const [side, sx, arm] of [['L', -1, 'LeftArm'], ['R', 1, 'RightArm']]) {
    if (o.layer?.sleeves) part(bones[arm], `${o.prefix}Sleeve${side}`, [0.11, 0.3, 0.11], [0, -0.14, 0], o.layer.color);
  }
  for (const [side, leg, knee, foot] of [['L', 'LeftUpLeg', 'LeftLeg', 'LeftFoot'], ['R', 'RightUpLeg', 'RightLeg', 'RightFoot']]) {
    part(bones[leg], `${o.prefix}Pants${side}`, [0.15, 0.43, 0.15], [0, -0.21, 0], o.pants);
    part(bones[knee], `${o.prefix}Shin${side}`, [0.14, 0.41, 0.14], [0, -0.2, 0], o.pants);
    part(bones[foot], `${o.prefix}Shoe${side}`, [0.14, 0.1, 0.26], [0, 0, 0], o.shoes);
  }
}
for (const [side, arm, fore, hand] of [['L', 'LeftArm', 'LeftForeArm', 'LeftHand'], ['R', 'RightArm', 'RightForeArm', 'RightHand']]) {
  part(bones[arm], `Body_UpperArm_${side}`, [0.09, 0.28, 0.09], [0, -0.14, 0], SKIN);
  part(bones[fore], `Body_Forearm_${side}`, [0.08, 0.26, 0.08], [0, -0.13, 0], SKIN);
  part(bones[hand], `Body_Hand_${side}`, [0.08, 0.09, 0.08], [0, 0, 0], SKIN);
}
for (const [side, leg, knee, foot] of [['L', 'LeftUpLeg', 'LeftLeg', 'LeftFoot'], ['R', 'RightUpLeg', 'RightLeg', 'RightFoot']]) {
  part(bones[leg], `Body_Thigh_${side}`, [0.13, 0.42, 0.13], [0, -0.21, 0], SKIN);
  part(bones[knee], `Body_Shin_${side}`, [0.12, 0.4, 0.12], [0, -0.2, 0], SKIN);
  part(bones[foot], `Body_Foot_${side}`, [0.13, 0.08, 0.24], [0, 0, 0], '#222222');
}
// Visage et cheveux (Hair_Updo)
sphere(head, 'Body_Head', 0.13, [0, 0.13, 0], SKIN, 8);
part(head, 'Eyes_L', [0.025, 0.02, 0.02], [-0.05, 0.14, 0.12], '#1a1a1a');
part(head, 'Eyes_R', [0.025, 0.02, 0.02], [0.05, 0.14, 0.12], '#1a1a1a');
sphere(head, 'Hair_Updo_1', 0.1, [0, 0.2, -0.07], AMARA.hair);
sphere(head, 'Hair_Updo_2', 0.085, [0, 0.24, -0.02], AMARA.hair);
part(head, 'Hair_Updo_3', [0.26, 0.05, 0.22], [0, 0.2, 0], AMARA.hair);
// Accessoires : boucles d'oreilles (tête), bracelet (poignet gauche)
// Les deux boucles forment une seule pièce « Acc_Earrings » (un seul bouton dans le studio)
{
  const ear = (x) => new THREE.SphereGeometry(0.02, 4, 2).translate(x, 0.13, 0);
  parts.push({ bone: head, name: 'Acc_Earrings', geo: mergeGeometries([ear(-0.13), ear(0.13)]), color: AMARA.accessories.Acc_Earrings });
}
torus(bones.LeftForeArm, 'Acc_Bracelet', 0.045, 0.013, [0, -0.2, 0], Math.PI / 2, AMARA.accessories.Acc_Bracelet);

// ---- Fusion en SkinnedMesh (un seul squelette, un seul os par pièce) ----
root.updateMatrixWorld(true);
const skeleton = new THREE.Skeleton(Object.values(bones));
const boneIndex = new Map(skeleton.bones.map((b, i) => [b, i]));
const scene = new THREE.Object3D();
scene.name = 'Scene';
scene.add(root);
// Les pièces sont construites dans le repère local de leur os (orientation de repos = identité) :
// on les décale à leur position monde de repos puis on les lie à l'os avec un poids de 1.
const finalMeshes = [];
for (const p of parts) {
  const bp = p.bone.getWorldPosition(new THREE.Vector3());
  const geo = p.geo.clone();
  geo.translate(bp.x, bp.y, bp.z);
  const count = geo.attributes.position.count;
  const idx = new Uint16Array(count * 4);
  const wgt = new Float32Array(count * 4);
  const bi = boneIndex.get(p.bone);
  for (let i = 0; i < count; i++) { idx[i * 4] = bi; wgt[i * 4] = 1; }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(wgt, 4));
  const mat = new THREE.MeshStandardMaterial({ color: p.color, roughness: 1, metalness: 0, flatShading: true });
  const sm = new THREE.SkinnedMesh(geo, mat);
  sm.name = p.name;
  sm.bind(skeleton, new THREE.Matrix4());
  finalMeshes.push(sm);
}
for (const m of finalMeshes) scene.add(m);

// ---- Animations ----
const FPS = 30, DUR = 2;
const clips = Object.entries(POSES).map(([name, fn]) => {
  const times = [], rows = { hipsPos: [], hipsRot: [], spine: [], head: [], armL: [], armR: [], foreL: [], foreR: [], legL: [], legR: [], kneeL: [], kneeR: [] };
  const n = Math.round(DUR * FPS);
  for (let f = 0; f <= n; f++) {
    const t = f / FPS;
    const pz = fn(t);
    times.push(t);
    rows.hipsPos.push(0, 0.95 + pz.hipY, 0);
    rows.hipsRot.push(...new THREE.Quaternion().setFromEuler(new THREE.Euler(0, pz.rootY, 0)).toArray());
    rows.spine.push(...new THREE.Quaternion().setFromEuler(new THREE.Euler(pz.spineX, 0, 0)).toArray());
    rows.head.push(...new THREE.Quaternion().setFromEuler(new THREE.Euler(pz.headX, pz.headY, 0)).toArray());
    rows.armL.push(...new THREE.Quaternion().setFromEuler(new THREE.Euler(pz.armLx, 0, pz.armLz)).toArray());
    rows.armR.push(...new THREE.Quaternion().setFromEuler(new THREE.Euler(pz.armRx, 0, pz.armRz)).toArray());
    rows.foreL.push(...new THREE.Quaternion().setFromEuler(new THREE.Euler(pz.elbowL, 0, 0)).toArray());
    rows.foreR.push(...new THREE.Quaternion().setFromEuler(new THREE.Euler(pz.elbowR, 0, 0)).toArray());
    rows.legL.push(...new THREE.Quaternion().setFromEuler(new THREE.Euler(pz.legLx, 0, 0)).toArray());
    rows.legR.push(...new THREE.Quaternion().setFromEuler(new THREE.Euler(pz.legRx, 0, 0)).toArray());
    rows.kneeL.push(...new THREE.Quaternion().setFromEuler(new THREE.Euler(pz.kneeL, 0, 0)).toArray());
    rows.kneeR.push(...new THREE.Quaternion().setFromEuler(new THREE.Euler(pz.kneeR, 0, 0)).toArray());
  }
  const tracks = [
    new THREE.VectorKeyframeTrack('Hips.position', times, rows.hipsPos),
    new THREE.QuaternionKeyframeTrack('Hips.quaternion', times, rows.hipsRot),
    new THREE.QuaternionKeyframeTrack('Spine.quaternion', times, rows.spine),
    new THREE.QuaternionKeyframeTrack('Head.quaternion', times, rows.head),
    new THREE.QuaternionKeyframeTrack('LeftArm.quaternion', times, rows.armL),
    new THREE.QuaternionKeyframeTrack('RightArm.quaternion', times, rows.armR),
    new THREE.QuaternionKeyframeTrack('LeftForeArm.quaternion', times, rows.foreL),
    new THREE.QuaternionKeyframeTrack('RightForeArm.quaternion', times, rows.foreR),
    new THREE.QuaternionKeyframeTrack('LeftUpLeg.quaternion', times, rows.legL),
    new THREE.QuaternionKeyframeTrack('RightUpLeg.quaternion', times, rows.legR),
    new THREE.QuaternionKeyframeTrack('LeftLeg.quaternion', times, rows.kneeL),
    new THREE.QuaternionKeyframeTrack('RightLeg.quaternion', times, rows.kneeR),
  ];
  return new THREE.AnimationClip(name, DUR, tracks);
});

// ---- Export GLB ----
const exporter = new GLTFExporter();
exporter.parse(
  scene,
  result => {
    mkdirSync(dirname(OUT), { recursive: true });
    writeFileSync(OUT, Buffer.from(result));
    console.log(`GLB écrit : ${OUT} (${(Buffer.byteLength(Buffer.from(result)) / 1e6).toFixed(2)} Mo, ${clips.length} clips)`);
  },
  err => { console.error('Échec export :', err); process.exitCode = 1; },
  { binary: true, animations: clips },
);
