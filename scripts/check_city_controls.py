#!/usr/bin/env python3
"""Test du contrôleur de /city (étape 4) : déplacement, course, saut et collisions avec les bâtiments.
Lit la position exposée dans #player-debug (data-px, data-pz, data-clip, data-jump)."""
import asyncio, sys
from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000/city?test=1"
CHROME = "/home/user/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome"
BLOCK_EDGE = 6.4  # bord intérieur du bloc (0,0) : 16 - 9.6

async def read(pg):
    return await pg.evaluate("() => { const d = document.getElementById('player-debug'); return {x: +d.dataset.px, z: +d.dataset.pz, clip: d.dataset.clip, jump: d.dataset.jump === 'true'}; }")

async def until(pg, pred, timeout_s=20):
    """Attend qu'une condition sur la position soit vraie (la simulation dépend de la cadence d'images)."""
    loop = asyncio.get_event_loop(); end = loop.time() + timeout_s
    while loop.time() < end:
        st = await read(pg)
        if pred(st): return st
        await pg.wait_for_timeout(200)
    return await read(pg)

async def main():
    fails = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"])
        pg = await b.new_page(viewport={"width": 1280, "height": 800})
        errors = []
        pg.on("pageerror", lambda e: errors.append(str(e)[:200]))
        await pg.goto(URL, timeout=170000)
        await pg.wait_for_timeout(8000)
        s0 = await read(pg)
        # 1. marche avant (Z, AZERTY) sur la route
        await pg.keyboard.down("z")
        s1 = await until(pg, lambda st: abs(st["z"] - s0["z"]) > 1.0)
        await pg.keyboard.up("z")
        moved = abs(s1["z"] - s0["z"])
        print(f"marche : Δz={moved:.2f} clip={s1['clip']}")
        if moved < 1.0: fails.append("marche sans effet")
        # 2. course (Maj + Z) : clip Run attendu
        await pg.keyboard.down("Shift"); await pg.keyboard.down("z")
        run_clip = (await until(pg, lambda st: st["clip"] == "Run", 20))["clip"]
        await pg.keyboard.up("z"); await pg.keyboard.up("Shift")
        print(f"course : clip={run_clip}")
        if run_clip != "Run": fails.append(f"course : clip {run_clip} au lieu de Run")
        # 3. saut : Espace, on doit voir jump=true
        await pg.wait_for_timeout(600)
        await pg.keyboard.down(" ")
        jumped = (await until(pg, lambda st: st["jump"], 5))["jump"]
        await pg.keyboard.up(" ")
        print(f"saut : en l'air={jumped}")
        if not jumped: fails.append("saut sans effet")
        # 4. collisions : poser le joueur juste avant le bloc (0,0), puis marcher en diagonale vers lui
        await pg.evaluate("() => window.__worldLifeTeleport(2.0, 2.0)")
        await pg.wait_for_timeout(600)
        worst = 0.0; samples = 0
        await pg.keyboard.down("d"); await pg.keyboard.down("s")
        for _ in range(30):
            await pg.wait_for_timeout(300)
            st = await read(pg); samples += 1
            worst = max(worst, min(st["x"], st["z"]))  # si > bord, le joueur est dans le bloc
        await pg.keyboard.up("d"); await pg.keyboard.up("s")
        print(f"collision : {samples} mesures, max(min(x,z)) = {worst:.2f} (bord du bloc {BLOCK_EDGE})")
        if worst < 0.5: fails.append("le joueur ne bouge pas en diagonale : test non concluant")
        elif worst > BLOCK_EDGE - 0.3: fails.append("le joueur traverse un bâtiment")
        if errors: fails.append(f"erreur de script : {errors[0]}")
        await b.close()
    print("RÉSULTAT :", "ÉCHEC : " + " ; ".join(fails) if fails else "OK")
    return 1 if fails else 0

if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
