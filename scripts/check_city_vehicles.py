#!/usr/bin/env python3
"""Test des véhicules garés de /city (étape 6) : GLB CC0 chargés, rendu PC et téléphone,
et collision réelle : le joueur marche vers un véhicule et doit s'arrêter sur sa boîte de collision.
Usage : check_city_vehicles.py [URL]  (URL par défaut : http://localhost:3000/city?test=1)"""
import asyncio, sys
from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000/city?test=1"
CHROME = "/home/user/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome"
RADIUS = 0.45  # rayon du joueur (components/city/CityGame.tsx)
SHOTS = "/home/user/captures"

async def read(pg):
    return await pg.evaluate("() => { const d = document.getElementById('player-debug'); return {x: +d.dataset.px, z: +d.dataset.pz}; }")

async def main():
    fails = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"])
        errors, glb_ok = [], set()
        for label, vp in [("PC", {"width": 1280, "height": 800}), ("téléphone", {"width": 390, "height": 844})]:
            pg = await b.new_page(viewport=vp)
            pg.on("pageerror", lambda e: errors.append(str(e)[:200]))
            def on_resp(r):
                if "/assets/city/vehicles/" in r.url and r.status == 200: glb_ok.add(r.url.split("/")[-1])
            pg.on("response", on_resp)
            await pg.goto(URL, timeout=170000)
            await pg.wait_for_timeout(9000)
            n = await pg.evaluate("() => (window.__worldLifeVehicles || []).length")
            print(f"{label} : {n} véhicules déclarés")
            if n < 10: fails.append(f"{label} : moins de 10 véhicules déclarés ({n})")
            await pg.screenshot(path=f"{SHOTS}/city-vehicles-{label}.png")
            if label == "PC":
                # collision : véhicule le plus proche du spawn, arrivée par l'ouest
                veh = await pg.evaluate("() => window.__worldLifeVehicles.find(v => v.x < 0 && Math.abs(v.z) < 60)")
                if not veh:
                    fails.append("aucun véhicule proche de la zone de test")
                else:
                    sx = veh["x"] - veh["hx"] - 3.5
                    await pg.evaluate(f"() => window.__worldLifeTeleport({sx}, {veh['z']})")
                    # rendu logiciel lent : on attend que la téléportation soit appliquée (pas de délai fixe)
                    loop = asyncio.get_event_loop(); end_t = loop.time() + 60
                    while loop.time() < end_t and abs((await read(pg))["x"] - sx) > 0.3:
                        await pg.wait_for_timeout(250)
                    start = await read(pg)
                    await pg.keyboard.down("d")
                    # on attend l'arrêt : position inchangée sur trois relevés consécutifs
                    last, still, end_t = None, 0, loop.time() + 90
                    while loop.time() < end_t and still < 3:
                        await pg.wait_for_timeout(500)
                        cur = await read(pg)
                        still = still + 1 if last is not None and abs(cur["x"] - last["x"]) < 1e-3 else 0
                        last = cur
                    await pg.keyboard.up("d")
                    end = last
                    wall = veh["x"] - veh["hx"] - RADIUS
                    print(f"collision {veh['model']} : départ x={start['x']:.2f}, arrêt x={end['x']:.2f}, paroi={wall:.2f}")
                    if end["x"] - start["x"] < 1.0: fails.append("le joueur ne se déplace pas vers le véhicule : test non concluant")
                    elif end["x"] > wall + 0.15: fails.append(f"le joueur traverse le véhicule {veh['model']}")
                    elif end["x"] < wall - 0.4: fails.append(f"arrêt trop tôt ({end['x']:.2f}) : test non concluant")
            await pg.close()
        await b.close()
    missing = 0
    print(f"GLB servis (200) : {len(glb_ok)}")
    if len(glb_ok) < 10: fails.append(f"GLB servis : {len(glb_ok)}/10")
    if errors: fails.append(f"erreur de script : {errors[0]}")
    print("RÉSULTAT :", "ÉCHEC : " + " ; ".join(fails) if fails else "OK")
    return 1 if fails else 0

if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
