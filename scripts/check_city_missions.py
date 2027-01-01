#!/usr/bin/env python3
"""Test des missions de /city (étape 8, sous-étape A) : sauvegarde réelle (localStorage, même clé que le jeu),
acceptation depuis le tableau (J), discussion avec Kevin (E), mission so2 « Bavarder avec Kevin » (2 discussions),
récompense versée une seule fois. Usage : check_city_missions.py [URL]  (défaut : http://localhost:3000/city?test=1)"""
import asyncio, json, sys
from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000/city?test=1"
CHROME = "/home/user/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome"
SAVE_KEY = "world-life-save-v1"
SHOTS = "/home/user/captures"

async def save(pg):
    return await pg.evaluate(f"() => JSON.parse(localStorage.getItem('{SAVE_KEY}') || 'null')")

async def poll(pg, expr, timeout_s=60):
    loop = asyncio.get_event_loop(); end = loop.time() + timeout_s
    while loop.time() < end:
        if await pg.evaluate(expr): return True
        await pg.wait_for_timeout(250)
    return False

async def click_talk(pg):
    return await pg.evaluate("""() => { const b = [...document.querySelectorAll('[data-testid=npc] button')].find(x => x.textContent.includes('Discuter'));
      if (!b) return false; b.click(); return true; }""")

async def main():
    fails = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"])
        pg = await b.new_page(viewport={"width": 1280, "height": 800})
        errors = []
        pg.on("pageerror", lambda e: errors.append(str(e)[:200]))
        await pg.goto(URL, timeout=170000)
        await pg.evaluate(f"() => localStorage.setItem('{SAVE_KEY}', JSON.stringify({{version: 1, characterId: 'amara'}}))")
        await pg.goto(URL, timeout=170000)
        if not await poll(pg, "() => !!window.__worldLifeTeleport", 150):
            fails.append("la scène ne s'est pas chargée"); 
        await pg.wait_for_timeout(1500)
        if not await poll(pg, "() => !!document.querySelector('[data-testid=featured]') || !!document.querySelector('[data-testid=no-save]')", 30):
            fails.append("panneau de session absent")

        # 1. accepter « Bavarder avec Kevin » depuis le tableau (J)
        await pg.keyboard.press("j")
        if not await poll(pg, "() => !!document.querySelector('[data-testid=board]')", 30): fails.append("tableau absent")
        await pg.locator("[data-testid=mission-so2] button").evaluate("b => b.click()")
        await pg.wait_for_timeout(500)
        s = await save(pg)
        st = (s or {}).get("missions", {}).get("so2", {}).get("status")
        print(f"accepter so2 : statut={st}")
        if st != "active": fails.append(f"so2 non acceptée (statut {st})")
        await pg.screenshot(path=f"{SHOTS}/city-missions-board.png", timeout=120000)
        await pg.keyboard.press("j")
        await pg.wait_for_timeout(300)

        # 2. approcher Kevin, E, discuter deux fois
        await pg.evaluate("() => window.__worldLifeTeleport(0, 6)")
        if not await poll(pg, "() => document.querySelector('[data-testid=hint]')?.textContent.includes('Kevin')", 60):
            fails.append("indication « parler à Kevin » absente")
        # bouton tactile « parler à Kevin » (même action que E)
        if not await poll(pg, "() => !!document.querySelector('[data-testid=context]')", 30): fails.append("bouton d'action absent près de Kevin")
        await pg.locator("[data-testid=context]").evaluate("b => b.click()")
        if not await poll(pg, "() => !!document.querySelector('[data-testid=npc]')", 30): fails.append("panneau PNJ absent")
        if not await click_talk(pg): fails.append("bouton « Discuter » introuvable")
        await pg.wait_for_timeout(500)
        s1 = await save(pg)
        c1 = (s1 or {}).get("counters", {}).get("social:kevin:talk", 0)
        print(f"discussion 1 : compteur={c1}")
        if c1 != 1: fails.append(f"compteur après 1 discussion = {c1}")
        if not await click_talk(pg): fails.append("bouton « Discuter » introuvable")
        await pg.wait_for_timeout(500)
        s2 = await save(pg)
        c2 = (s2 or {}).get("counters", {}).get("social:kevin:talk", 0)
        st2 = (s2 or {}).get("missions", {}).get("so2", {}).get("status")
        cr2 = (s2 or {}).get("credits")
        print(f"discussion 2 : compteur={c2} so2={st2} crédits={cr2}")
        if c2 != 2: fails.append(f"compteur après 2 discussions = {c2}")
        if st2 != "success": fails.append(f"so2 non réussie (statut {st2})")

        # 3. une troisième discussion ne doit pas reverser la récompense
        if not await click_talk(pg): fails.append("bouton « Discuter » introuvable")
        await pg.wait_for_timeout(500)
        s3 = await save(pg)
        cr3 = (s3 or {}).get("credits")
        print(f"discussion 3 : crédits={cr3} (après récompense {cr2})")
        if cr3 != cr2: fails.append(f"récompense versée deux fois ({cr2} -> {cr3})")
        s_reward = 600
        await pg.screenshot(path=f"{SHOTS}/city-missions-npc.png", timeout=120000)

        # 4. rechargement : la progression persiste (sauvegarde réelle)
        await pg.reload(timeout=170000)
        await poll(pg, "() => !!window.__worldLifeTeleport", 150)
        await pg.wait_for_timeout(1500)
        s4 = await save(pg)
        if (s4 or {}).get("missions", {}).get("so2", {}).get("status") != "success" or (s4 or {}).get("credits") != cr3:
            fails.append("progression non conservée après rechargement")
        if errors: fails.append(f"erreur de script : {errors[0]}")
        await b.close()
    print("RÉSULTAT :", "ÉCHEC : " + " ; ".join(fails) if fails else "OK")
    return 1 if fails else 0

if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
