#!/usr/bin/env python3
"""Inspecteur GLB : budget mobile de AMARA.md (30-50k triangles, < 10 Mo, textures 1024-2048)
et contrôle des noms imposés. Usage : python3 scripts/inspect_glb.py chemin.glb"""
import json, struct, sys
from pathlib import Path

def read_glb(path):
    data = Path(path).read_bytes()
    if data[:4] != b"glTF":
        raise ValueError("ce n'est pas un GLB")
    jlen, jtype = struct.unpack_from("<I4s", data, 12)
    if jtype != b"JSON":
        raise ValueError("premier chunk non JSON")
    gltf = json.loads(data[20:20 + jlen])
    return data, gltf

def triangles(gltf):
    total = 0
    for mesh in gltf.get("meshes", []):
        for prim in mesh.get("primitives", []):
            acc = gltf["accessors"][prim["indices"]] if "indices" in prim else gltf["accessors"][prim["attributes"]["POSITION"]]
            total += acc["count"] // (3 if prim.get("mode", 4) == 4 else 1)
    return total

def main(path):
    data, g = read_glb(path)
    size_mb = len(data) / 1e6
    names = [n.get("name", "") for n in g.get("nodes", [])]
    clips = [a.get("name", "") for a in g.get("animations", [])]
    tris = triangles(g)
    textures = len(g.get("textures", []))
    issues, notes = [], []
    if tris > 50000: issues.append(f"{tris} triangles : au-dessus du budget mobile (50 000)")
    elif tris < 30000: notes.append(f"{tris} triangles : sous le budget mobile (30 000)")
    else: notes.append(f"{tris} triangles : dans le budget (30 000 à 50 000)")
    if size_mb > 10: issues.append(f"{size_mb:.2f} Mo : au-dessus de 10 Mo")
    else: notes.append(f"{size_mb:.2f} Mo : sous 10 Mo")
    for need in ["Idle", "Walk", "Run", "Turn", "Talk"]:
        if need not in clips: issues.append(f"clip imposé manquant : {need}")
    for prefix in ["Body", "Eye", "Hair_", "Outfit_Casual_", "Outfit_Pro_", "Outfit_Travel_", "Acc_"]:
        if not any(n.startswith(prefix) for n in names): issues.append(f"pièce imposée manquante : {prefix}*")
    if textures: notes.append(f"textures : {textures} (PS2 : 128 px, NEAREST ; AMARA.md demande 1024-2048 px pour la version finale)")
    else: notes.append("textures : 0 (AMARA.md demande PBR 1024-2048 px)")
    notes.append(f"clips : {', '.join(clips)}")
    print(f"Fichier : {path}")
    for n in notes: print("  -", n)
    for i in issues: print("  ! ", i)
    print("RÉSULTAT :", "à corriger" if issues else "conforme au budget et aux noms")
    return 1 if issues else 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "public/assets/characters/amara/amara_provisoire.glb"))
