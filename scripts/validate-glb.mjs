// Usage : node scripts/validate-glb.mjs [chemin.glb]
import { readFileSync, existsSync } from 'node:fs';
const file = process.argv[2] ?? 'public/assets/characters/amara/amara.glb';
const fail = m => { console.error('ÉCHEC', m); process.exitCode = 1; };
if (!existsSync(file)) { fail(`fichier absent : ${file}`); process.exit(); }
const buf = readFileSync(file);
if (buf.length < 20 || buf.toString('ascii', 0, 4) !== 'glTF') { fail('ce n’est pas un GLB'); process.exit(); }
const g = JSON.parse(buf.toString('utf8', 20, 20 + buf.readUInt32LE(12)));
const nodes = g.nodes ?? [];
const names = nodes.map(n => n.name ?? '');
const clips = (g.animations ?? []).map(a => a.name);
for (const c of ['Idle', 'Walk', 'Run', 'Turn', 'Talk']) if (!clips.includes(c)) fail(`clip manquant : ${c}`);
if (!g.skins?.length) fail('aucun squelette (skin)');
const joints = new Set((g.skins ?? []).flatMap(s => s.joints).map(i => names[i].replace(/^mixamorig:?/, '')));
for (const b of ['Hips', 'Spine', 'Neck', 'Head', ...['Left', 'Right'].flatMap(s =>
  ['Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot'].map(p => s + p))])
  if (!joints.has(b)) fail(`os manquant : ${b}`);
for (const p of ['Body', 'Hair', 'Eye', 'Outfit_Casual_', 'Outfit_Pro_', 'Outfit_Travel_'])
  if (!names.some(n => n.startsWith(p))) fail(`mesh manquant : ${p}*`);
nodes.forEach(n => { if (n.mesh !== undefined && /^(Outfit_|Body)/.test(n.name) && n.skin === undefined) fail(`non skinné : ${n.name}`); });
if ((g.skins?.length ?? 0) > 1) {
  const sets = new Set(g.skins.map(s => names[s.joints[0]]));
  if (sets.size > 1) fail('plusieurs armatures détectées');
}
if (buf.length > 10e6) console.warn('ATTENTION : plus de 10 Mo, lourd pour mobile');
console.log(`Clips : ${clips.join(', ') || 'aucun'} | os : ${joints.size} | ${(buf.length / 1e6).toFixed(1)} Mo`);
if (!process.exitCode) console.log('OK : structure conforme (déformations et clipping à vérifier à l’œil)');
