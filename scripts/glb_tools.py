#!/usr/bin/env python3
"""Outils Python pour le GLB provisoire d'Amara (lot 9).
  audit    : poids de peau, squelettes dupliqués, matériaux, UV
  fix      : dédoublonne les squelettes et lisse les poids aux articulations
  textures : ajoute des textures PBR procédurales (albédo + rugosité), PS2 : petite résolution, filtrage NEAREST
Usage : python3 scripts/glb_tools.py audit|fix|textures chemin.glb [sortie.glb]"""
import json, struct, sys, io, zlib
import numpy as np
from PIL import Image

COMP = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NCOMP = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}

def load(path):
    d = open(path, "rb").read()
    jl, _ = struct.unpack_from("<I4s", d, 12)
    g = json.loads(d[20:20 + jl])
    bl, _ = struct.unpack_from("<I4s", d, 20 + jl)
    binary = bytearray(d[28 + jl:28 + jl + bl])
    return g, binary

def save(path, g, binary):
    jb = json.dumps(g, separators=(",", ":")).encode()
    jb += b" " * ((4 - len(jb) % 4) % 4)
    binary = bytes(binary) + b"\0" * ((4 - len(binary) % 4) % 4)
    g["buffers"][0]["byteLength"] = len(binary)
    jb = json.dumps(g, separators=(",", ":")).encode()
    jb += b" " * ((4 - len(jb) % 4) % 4)
    total = 12 + 8 + len(jb) + 8 + len(binary)
    out = struct.pack("<4sII", b"glTF", 2, total) + struct.pack("<I4s", len(jb), b"JSON") + jb
    out += struct.pack("<I4s", len(binary), b"BIN\0") + binary
    open(path, "wb").write(out)

def read_acc(g, binary, idx):
    a = g["accessors"][idx]
    bv = g["bufferViews"][a["bufferView"]]
    dt = COMP[a["componentType"]]
    n = NCOMP[a["type"]]
    item = np.dtype(dt).itemsize
    stride = bv.get("byteStride", item * n)
    off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    raw = np.frombuffer(binary, dtype=np.uint8, count=stride * a["count"], offset=off).reshape(a["count"], stride)
    return np.frombuffer(raw[:, : item * n].tobytes(), dtype=dt).reshape(a["count"], n)

def audit(g, binary):
    problems, notes = [], []
    skins = g.get("skins", [])
    notes.append(f"squelettes : {len(skins)} (attendu : 1)")
    if len(skins) > 1:
        same = all(s["joints"] == skins[0]["joints"] for s in skins)
        ibm_same = all(np.allclose(read_acc(g, binary, s["inverseBindMatrices"]), read_acc(g, binary, skins[0]["inverseBindMatrices"])) for s in skins)
        notes.append(f"  joints identiques : {same} ; matrices de liaison identiques : {ibm_same}")
        if not (same and ibm_same): problems.append("squelettes différents : fusion impossible sans risque")
        else: problems.append("squelette dupliqué : fusion recommandée (python3 scripts/glb_tools.py fix)")
    multi, zero_sum, bad_idx = 0, 0, 0
    njoints = len(skins[0]["joints"]) if skins else 0
    influenced = {}
    for m in g["meshes"]:
        for p in m["primitives"]:
            if "JOINTS_0" not in p["attributes"]: continue
            j = read_acc(g, binary, p["attributes"]["JOINTS_0"]).astype(int)
            w = read_acc(g, binary, p["attributes"]["WEIGHTS_0"]).astype(float)
            sums = w.sum(axis=1)
            zero_sum += int(np.sum(np.abs(sums - 1) > 1e-3))
            multi += int(np.sum((w > 1e-4).sum(axis=1) > 1))
            bad_idx += int(np.sum(j >= njoints))
            influenced[m.get("name", "?")] = sorted(set(j[w > 1e-4].tolist()))
    notes.append(f"sommes des poids différentes de 1 : {zero_sum} sommet(s)")
    notes.append(f"sommets liés à plusieurs os : {multi} (rigide = 0 ; PS2 accepte le rigide)")
    notes.append(f"index d'os hors squelette : {bad_idx}")
    if zero_sum or bad_idx: problems.append("poids invalides")
    mats = g.get("materials", [])
    notes.append(f"matériaux : {len(mats)}, textures : {len(g.get('textures', []))}")
    no_uv = sum(1 for m in g["meshes"] for p in m["primitives"] if "TEXCOORD_0" not in p["attributes"])
    notes.append(f"primitives sans UV : {no_uv}")
    return notes, problems

def fix_skins(g):
    skins = g.get("skins", [])
    if len(skins) <= 1: return 0
    for n in g["nodes"]:
        if "skin" in n: n["skin"] = 0
    g["skins"] = skins[:1]
    # les sommets pointent déjà vers des indices d'os qui sont les mêmes pour chaque skin
    return len(skins) - 1

def joint_positions(g):
    """Position monde de repos de chaque nœud (bind pose : translations seulement)."""
    parent = {}
    for i, n in enumerate(g["nodes"]):
        for c in n.get("children", []): parent[c] = i
    pos = {}
    def world(i):
        if i in pos: return pos[i]
        t = np.array(g["nodes"][i].get("translation", [0, 0, 0]), float)
        pos[i] = t if i not in parent else world(parent[i]) + t
        return pos[i]
    for i in range(len(g["nodes"])): world(i)
    return pos, parent

def smooth_joints(g, binary, radius=0.07, maxw=0.5):
    """Mélange les poids près des articulations : un sommet proche de l'os B reçoit une part de son parent P.
    Supprime les coupures visibles aux épaules et aux hanches sans changer le squelette."""
    skin = g["skins"][0]
    joints = skin["joints"]
    pos, parent = joint_positions(g)
    jpos = {j: pos[j] for j in joints}
    jparent = {j: parent.get(j) for j in joints}
    jindex = {j: k for k, j in enumerate(joints)}
    changed = 0
    for m in g["meshes"]:
        for prim in m["primitives"]:
            if "JOINTS_0" not in prim["attributes"]: continue
            J = read_acc(g, binary, prim["attributes"]["JOINTS_0"]).astype(np.uint16)
            W = read_acc(g, binary, prim["attributes"]["WEIGHTS_0"]).astype(np.float32)
            P = read_acc(g, binary, prim["attributes"]["POSITION"]).astype(np.float64)
            dom = J[np.arange(len(J)), W.argmax(1)]
            newJ = np.zeros((len(J), 4), np.uint16); newW = np.zeros((len(J), 4), np.float32)
            touched = False
            for i in range(len(J)):
                b = joints[dom[i]]
                par = jparent.get(b)
                d = np.linalg.norm(P[i] - jpos[b])
                if par is not None and par in jindex and d < radius:
                    w_par = maxw * (1 - d / radius)
                    newJ[i, 0], newW[i, 0] = dom[i], 1 - w_par
                    newJ[i, 1], newW[i, 1] = jindex[par], w_par
                    touched = True
                else:
                    newJ[i, 0], newW[i, 0] = dom[i], 1.0
            if not touched: continue
            changed += 1
            # nouveaux accesseurs ajoutés en fin de binaire
            for key, arr, ctype, typ in (("JOINTS_0", newJ, 5123, "VEC4"), ("WEIGHTS_0", newW, 5126, "VEC4")):
                while len(binary) % 4: binary.append(0)
                off = len(binary); data = arr.tobytes(); binary.extend(data)
                g["bufferViews"].append({"buffer": 0, "byteOffset": off, "byteLength": len(data)})
                g["accessors"].append({"bufferView": len(g["bufferViews"]) - 1, "componentType": ctype, "count": len(arr), "type": typ})
                prim["attributes"][key] = len(g["accessors"]) - 1
    return changed

def fix_all(g, binary):
    removed = fix_skins(g)
    changed = smooth_joints(g, binary)
    return removed, changed

def make_png(arr):
    buf = io.BytesIO()
    Image.fromarray(arr).save(buf, format="PNG", optimize=True)
    return buf.getvalue()

def textures(g, binary):
    rng = np.random.default_rng(7)
    S = 128  # PS2 : petite texture, au-dessus de 256 ça ne ressemble plus à la PS2
    cache = {}
    g.setdefault("images", []); g.setdefault("textures", []); g.setdefault("samplers", [])
    g["samplers"].append({"magFilter": 9728, "minFilter": 9728, "wrapS": 10497, "wrapT": 10497})
    added = 0
    for mat in g.get("materials", []):
        pbr = mat.setdefault("pbrMetallicRoughness", {})
        base = pbr.get("baseColorFactor", [1, 1, 1, 1])
        key = tuple(round(c, 3) for c in base)
        if key not in cache:
            # glTF stocke baseColorFactor en linéaire ; une texture PNG est en sRGB : on convertit
            lin = np.clip(np.array(base[:3]), 0, 1)
            srgb = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * np.power(lin, 1 / 2.4) - 0.055)
            col = srgb * 255
            yy, xx = np.mgrid[0:S, 0:S]
            # tissage léger (vêtements) + bruit fin (peau/cheveux) : variation de luminosité
            weave = 0.92 + 0.08 * np.sin(xx * np.pi / 2) * np.sin(yy * np.pi / 2)
            grain = 1 + rng.normal(0, 0.035, (S, S))
            shade = np.clip(weave * grain, 0.75, 1.1)
            rgb = np.clip(col[None, None, :] * shade[..., None], 0, 255).astype(np.uint8)
            rough = np.clip(np.full((S, S), 0.85) + rng.normal(0, 0.05, (S, S)), 0, 1)
            # canal G = rugosité, B = métal (0) : format metallicRoughness
            mr = np.stack([np.zeros((S, S)), (rough * 255), np.zeros((S, S))], -1).astype(np.uint8)
            # ajout des deux images au binaire
            images_idx = []
            for arr in (rgb, mr):
                data = make_png(arr)
                while len(binary) % 4: binary.append(0)
                off = len(binary)
                binary.extend(data)
                g["bufferViews"].append({"buffer": 0, "byteOffset": off, "byteLength": len(data)})
                g["images"].append({"bufferView": len(g["bufferViews"]) - 1, "mimeType": "image/png"})
                images_idx.append(len(g["images"]) - 1)
            g["textures"].append({"source": images_idx[0], "sampler": len(g["samplers"]) - 1})
            g["textures"].append({"source": images_idx[1], "sampler": len(g["samplers"]) - 1})
            cache[key] = (len(g["textures"]) - 2, len(g["textures"]) - 1)
        bt, mt = cache[key]
        pbr["baseColorTexture"] = {"index": bt}
        pbr["metallicRoughnessTexture"] = {"index": mt}
        pbr["metallicFactor"] = 0.0
        pbr["roughnessFactor"] = 1.0
        pbr["baseColorFactor"] = [1, 1, 1, 1]
        added += 1
    return added, len(cache)

def main():
    cmd, path = sys.argv[1], sys.argv[2]
    out = sys.argv[3] if len(sys.argv) > 3 else path
    g, binary = load(path)
    if cmd == "audit":
        notes, problems = audit(g, binary)
        for n in notes: print("  -", n)
        for p in problems: print("  !", p)
        print("RÉSULTAT :", "à corriger" if problems else "OK")
        return 1 if problems else 0
    if cmd == "fix":
        removed, changed = fix_all(g, binary)
        print(f"squelettes dupliqués supprimés : {removed} ; primitives lissées aux articulations : {changed}")
    if cmd == "textures":
        n, u = textures(g, binary)
        print(f"matériaux texturés : {n} ; textures uniques : {u} (albédo + rugosité)")
    save(out, g, binary)
    print("écrit :", out)
    return 0

if __name__ == "__main__":
    sys.exit(main())
