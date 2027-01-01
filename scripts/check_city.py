#!/usr/bin/env python3
"""Test automatisé de la route /city (étape 2) : pas d'erreur de script, canvas 3D non vide, rendu au PC et au téléphone.
Usage : python3 scripts/check_city.py [URL]"""
import asyncio, sys, pathlib
import numpy as np
from PIL import Image
from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000/city"
OUT = pathlib.Path("captures"); OUT.mkdir(exist_ok=True)
CHROME = "/home/user/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome"

async def run(browser, name, vw, vh):
    pg = await browser.new_page(viewport={"width": vw, "height": vh})
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)[:200]))
    pg.on("console", lambda m: errors.append(m.text[:200]) if m.type == "error" else None)
    await pg.goto(URL, timeout=170000)
    shot = OUT / f"city-{name}.png"
    # rendu logiciel lent : on attend une image réellement dessinée (écart-type >= 5), 60 s au plus
    loop = asyncio.get_event_loop(); end_t = loop.time() + 60
    while True:
        await pg.wait_for_timeout(2000)
        await pg.screenshot(path=str(shot))
        if float(np.asarray(Image.open(shot).convert("L"), dtype=float).std()) >= 5 or loop.time() > end_t:
            break
    canvas = await pg.locator("canvas").count()
    await pg.close()
    a = np.asarray(Image.open(shot).convert("L"), dtype=float)
    spread = float(a.std())
    fails = []
    if errors: fails.append(f"{len(errors)} erreur(s) : {errors[0]}")
    if canvas < 1: fails.append("pas de canvas")
    if spread < 5: fails.append(f"rendu vide (écart-type {spread:.1f})")
    print(f"[{name}] canvas={canvas} erreurs={len(errors)} écart-type={spread:.1f}")
    return fails

async def main():
    fails = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"])
        for name, w, h in [("pc", 1280, 800), ("tel", 390, 844)]:
            fails += await run(b, name, w, h)
        await b.close()
    print("RÉSULTAT :", "ÉCHEC : " + " ; ".join(fails) if fails else "OK")
    return 1 if fails else 0

if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
