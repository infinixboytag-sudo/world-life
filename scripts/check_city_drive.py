#!/usr/bin/env python3
"""Test de conduite de /city (étape 7) : monter (E), avancer, heurter une voiture garée (collision réelle),
tourner, reculer, descendre (E) et laisser la voiture sur place.
Lit #player-debug (data-mode, data-cx, data-cz, data-yaw, data-speed, data-bumps, data-hint, data-dropped).
Usage : check_city_drive.py [URL]   (défaut : http://localhost:3000/city?test=1)"""
import asyncio, sys
from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000/city?test=1"
CHROME = "/home/user/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome"
SHOTS = "/home/user/captures"

async def dbg(pg):
    return await pg.evaluate("""() => { const el = document.getElementById('player-debug'); if (!el) return null; const d = el.dataset;
      return {mode: d.mode, px: +d.px, pz: +d.pz, cx: +d.cx, cz: +d.cz, yaw: +d.yaw, speed: +d.speed,
              bumps: +(d.bumps || 0), hint: d.hint, dropped: +(d.dropped || 0)}; }""")

async def until(pg, pred, timeout_s=60):
    loop = asyncio.get_event_loop(); end = loop.time() + timeout_s
    st = await dbg(pg)
    while loop.time() < end:
        st = await dbg(pg)
        if st and pred(st): return st, True
        await pg.wait_for_timeout(200)
    return st, False

async def main():
    fails = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"])
        pg = await b.new_page(viewport={"width": 1280, "height": 800})
        errors = []
        pg.on("pageerror", lambda e: errors.append(str(e)[:200]))
        await pg.goto(URL, timeout=170000)
        # attendre le montage de la page et l'exposition des véhicules (rendu logiciel lent)
        loop = asyncio.get_event_loop(); end = loop.time() + 120
        while loop.time() < end:
            ready = await pg.evaluate("() => !!window.__worldLifeTeleport && (window.__worldLifeVehicles || []).length > 0")
            if ready: break
            await pg.wait_for_timeout(500)
        cars = await pg.evaluate("() => window.__worldLifeVehicles")
        A = next(c for c in cars if c["x"] == -62.5 and c["z"] == 16)    # voiture à monter
        B = next(c for c in cars if c["x"] == -62.5 and c["z"] == -16)   # voiture garée devant (obstacle)
        print(f"voiture A : {A['model']} (z={A['z']}), obstacle B : {B['model']} (z={B['z']}, hz={B['hz']})")

        # 1. approche puis monter
        await pg.evaluate(f"() => window.__worldLifeTeleport({A['x'] - 2.5}, {A['z']})")
        st, ok = await until(pg, lambda st: abs(st["px"] - (A["x"] - 2.5)) < 0.3 and "monter" in st["hint"])
        print(f"indication : « {st['hint']} »")
        if not ok: fails.append("indication « monter » absente près de la voiture")
        await pg.keyboard.press("e")
        st, ok = await until(pg, lambda st: st["mode"] == "drive")
        print(f"monter : mode={st['mode']}")
        if not ok: fails.append("E ne fait pas monter dans la voiture")
        await pg.screenshot(path=f"{SHOTS}/city-drive-1.png")

        # 2. avancer (W) jusqu'à heurter B : collision réelle, la voiture s'arrête devant
        await pg.keyboard.down("w")
        st, ok = await until(pg, lambda st: st["bumps"] >= 1 and st["speed"] == 0, 150)
        await pg.keyboard.up("w")
        print(f"collision : bumps={st['bumps']} vitesse={st['speed']:.2f} cz={st['cz']:.2f} (B.z={B['z']}, B.hz={B['hz']}, A.hz={A['hz']})")
        if not ok or st["bumps"] < 1: fails.append("la voiture n'a pas heurté l'obstacle")
        front_min = B["z"] + B["hz"] + A["hz"] - 0.4
        if st["cz"] < front_min: fails.append(f"la voiture pénètre l'obstacle (cz={st['cz']:.2f} < {front_min:.2f})")
        await pg.screenshot(path=f"{SHOTS}/city-drive-2.png")

        # 3. reculer (S) puis tourner (S + A) : le cap doit changer
        await pg.keyboard.down("s")
        st, ok = await until(pg, lambda st: st["speed"] < -1.5, 30)
        yaw0 = st["yaw"]
        await pg.keyboard.down("a")
        st, ok2 = await until(pg, lambda st: abs(st["yaw"] - yaw0) > 0.15, 30)
        await pg.keyboard.up("a"); await pg.keyboard.up("s")
        print(f"recul : vitesse={st['speed']:.2f} ; virage : Δcap={st['yaw'] - yaw0:+.2f} rad")
        if not ok: fails.append("marche arrière inopérante")
        if not ok2: fails.append("la direction ne fait pas tourner la voiture")
        await pg.wait_for_timeout(500)

        # 4. descendre (E) : la voiture reste sur place, le piéton est à côté
        st_before = await dbg(pg)
        await pg.keyboard.press("e")
        st, ok = await until(pg, lambda st: st["mode"] == "walk")
        print(f"descendre : mode={st['mode']} voitures laissées={st['dropped']} px={st['px']:.2f} pz={st['pz']:.2f}")
        if not ok: fails.append("E ne fait pas descendre")
        if st["dropped"] != 1: fails.append(f"voiture non laissée sur place ({st['dropped']})")
        gap = ((st["px"] - st_before["cx"]) ** 2 + (st["pz"] - st_before["cz"]) ** 2) ** 0.5
        if ok and not (1.5 < gap < 3.5): fails.append(f"le piéton ne sort pas à côté de la voiture (écart {gap:.2f} m)")
        if errors: fails.append(f"erreur de script : {errors[0]}")
        await b.close()
    print("RÉSULTAT :", "ÉCHEC : " + " ; ".join(fails) if fails else "OK")
    return 1 if fails else 0

if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
