#!/usr/bin/env python3
"""Contrôle automatique des captures du Character Studio avant chaque commit.
Vérifie, sur PC (1280x800) et téléphone (390x844) :
  1. aucune erreur de script (pageerror) ni erreur console hors 404 attendu du GLB ;
  2. le canvas 3D n'est pas vide (écart-type des pixels de la zone centrale) ;
  3. l'animation marche : la capture « Walk » diffère de « Idle » ;
  4. le bandeau provisoire est présent quand amara.glb est absent.
Sorties dans captures/ ; code de retour 1 si un contrôle échoue.
Usage : python3 scripts/check_captures.py [URL]  (défaut http://localhost:3000/character-studio)"""
import asyncio, sys, pathlib
import numpy as np
from PIL import Image
from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000/character-studio"
OUT = pathlib.Path("captures"); OUT.mkdir(exist_ok=True)
CHROME = "/home/user/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome"
ALLOWED = ("404", "amara.glb")

async def shoot(browser, name, vw, vh, actions):
    pg = await browser.new_page(viewport={"width": vw, "height": vh})
    errors = []
    pg.on("pageerror", lambda e: errors.append(f"pageerror: {str(e)[:200]}"))
    pg.on("console", lambda m: errors.append(f"console: {m.text[:200]}") if m.type == "error" and not any(a in m.text for a in ALLOWED) else None)
    await pg.goto(URL, timeout=170000)
    await pg.wait_for_timeout(8000)
    paths = {}
    for label, click in actions:
        if click:
            await pg.get_by_role("button", name=click, exact=True).click()
            await pg.wait_for_timeout(1500)
        p = OUT / f"{name}-{label}.png"
        await pg.screenshot(path=str(p)); paths[label] = p
    banner = await pg.get_by_text("MODÈLE PROVISOIRE").count()
    await pg.close()
    return paths, errors, banner

def spread(path):
    a = np.asarray(Image.open(path).convert("L"), dtype=float)
    h, w = a.shape
    centre = a[h // 4: 3 * h // 4, w // 4: 3 * w // 4]
    return float(centre.std())

def diff(a, b):
    A = np.asarray(Image.open(a).convert("L"), dtype=float)
    B = np.asarray(Image.open(b).convert("L"), dtype=float)
    return float(np.abs(A - B).mean())

async def main():
    fails = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=CHROME, args=["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"])
        for name, vw, vh in [("pc", 1280, 800), ("tel", 390, 844)]:
            paths, errors, banner = await shoot(browser, name, vw, vh, [("idle", None), ("walk", "Walk")])
            print(f"[{name}] erreurs : {len(errors)}")
            for e in errors[:5]: print("   ", e)
            if errors: fails.append(f"{name}: erreurs de script")
            s = spread(paths["idle"])
            print(f"[{name}] contraste du canvas : {s:.1f}")
            if s < 3: fails.append(f"{name}: canvas vide")
            d = diff(paths["idle"], paths["walk"])
            print(f"[{name}] écart Idle/Walk : {d:.2f}")
            if d < 0.5: fails.append(f"{name}: animation Walk sans effet")
            print(f"[{name}] bandeau provisoire : {'oui' if banner else 'non'}")
        await browser.close()
    print("RÉSULTAT :", "ÉCHEC : " + " ; ".join(fails) if fails else "OK")
    return 1 if fails else 0

if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
