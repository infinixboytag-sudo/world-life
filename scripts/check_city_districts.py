#!/usr/bin/env python3
"""Test des quartiers de /city (étape 5) : le quartier affiché suit le joueur, et chargement/déchargement
par distance. Utilise le point de test ?test=1 pour placer le joueur (Centre puis Deido)."""
import asyncio, sys
from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000/city?test=1"
CHROME = "/home/user/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome"

async def state(pg):
    return await pg.evaluate("""() => { const d = document.getElementById('player-debug');
        return {current: d.dataset.current, loaded: d.dataset.districts.split(',').filter(Boolean)}; }""")

async def until(pg, pred, timeout_s=20):
    loop = asyncio.get_event_loop(); end = loop.time() + timeout_s
    st = await state(pg)
    while loop.time() < end:
        st = await state(pg)
        if pred(st): return st, True
        await pg.wait_for_timeout(300)
    return st, False

async def main():
    fails = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"])
        pg = await b.new_page(viewport={"width": 1280, "height": 800})
        errors = []
        pg.on("pageerror", lambda e: errors.append(str(e)[:200]))
        await pg.goto(URL, timeout=170000)
        await pg.wait_for_timeout(6000)
        st, ok = await until(pg, lambda s: s["current"] == "Centre-ville")
        print(f"départ : quartier={st['current']} chargés={st['loaded']}")
        if not ok: fails.append("départ : Centre-ville non détecté")
        # Deido : centre (256, 0), très loin du Centre (et de Bonanjo, à 384 m)
        await pg.evaluate("() => window.__worldLifeTeleport(256, 0)")
        st, ok = await until(pg, lambda s: s["current"] == "Deido" and "bonanjo" not in s["loaded"])
        print(f"Deido : quartier={st['current']} chargés={st['loaded']}")
        if st["current"] != "Deido": fails.append(f"quartier affiché {st['current']} au lieu de Deido")
        if "deido" not in st["loaded"]: fails.append("Deido non chargé")
        if "bonanjo" in st["loaded"] or "centre" in st["loaded"]: fails.append("quartiers lointains non déchargés")
        # retour au Centre : Deido doit être déchargé
        await pg.evaluate("() => window.__worldLifeTeleport(0, 0)")
        st, ok = await until(pg, lambda s: s["current"] == "Centre-ville" and "deido" not in s["loaded"])
        print(f"retour : quartier={st['current']} chargés={st['loaded']}")
        if "deido" in st["loaded"]: fails.append("Deido encore chargé après retour")
        if st["current"] != "Centre-ville": fails.append("retour au Centre non affiché")
        if errors: fails.append(f"erreur de script : {errors[0]}")
        await b.close()
    print("RÉSULTAT :", "ÉCHEC : " + " ; ".join(fails) if fails else "OK")
    return 1 if fails else 0

if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
