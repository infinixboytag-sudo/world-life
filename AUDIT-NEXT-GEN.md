# WORLD LIFE – Audit du dépôt et plan technique (étape 1)

Date : 2026-12-30. Source : dépôt local `/home/user` (commit `a1ea1a2`). GitHub n'est pas branché dans cette session.

## 1. État réel du code

| Zone | Fichiers | Constat |
|---|---|---|
| Jeu principal | `components/GameCanvas.tsx`, `game/DoualaScene.ts` (988 lignes), `components/GameScreen.tsx` (1026 lignes) | **Phaser 3.90, 2D**. C'est le jeu joué aujourd'hui. |
| Logique métier | `game/logic.ts` (444), `game/missions.ts` (120), `game/career.ts` (228), `game/data.ts` (421), `game/types.ts` (188) | Réutilisable tel quel : économie, missions, carrière. Indépendant du rendu. |
| Sauvegarde | `game/save.ts` (local), `game/cloud.ts`, `app/api/save/route.ts` | Local + cloud via **Neon** (`WORLD_LIFE_DATABASE_URL`, `pg`). **Pas Supabase.** |
| Prototype 3D | `components/Prototype3D.tsx` (205), `app/3d` | Three.js, scène Bonanjo vue du dessus. Non branché au jeu. |
| Character Studio | `components/character-studio/*` | R3F. Personnages **PS2 procéduraux provisoires** ; GLB provisoire `amara_provisoire.glb` (788 triangles, 8 clips, 18 os). |
| Backend Python | `scripts/*.py` uniquement | **Aucun service Python dans l'appli.** Les API sont en TypeScript (`app/api/save`). |
| Tests | aucun | Pas de framework de test. Seuls `typecheck` (`tsc`) et les scripts de contrôle (`check_captures.py`, `validate-glb.mjs`). |
| Assets 3D | `public/assets/characters/amara/` | Un seul GLB provisoire. **Aucun décor, véhicule, PNJ ni ville en 3D.** |

Validation : `npm run typecheck` passe.

## 2. Écarts entre le cahier des charges et le code

1. **Rendu** : le jeu est en 2D Phaser ; le cahier demande une ville 3D. Il faut une migration progressive, pas une réécriture.
2. **Backend Python** : le cahier demande FastAPI + Pydantic. Le projet n'a que du TypeScript côté API.
3. **Base** : le cahier demande Supabase comme source de vérité ; le code utilise Neon. La feuille de route (ligne 77) indique que Neon est conservé sauf décision contraire de l'utilisateur.
4. **Niveau visuel** : la consigne initiale disait « PS2 ; PS3 seulement si PS2 bloque » ; la nouvelle demande vise la qualité PS3. À confirmer.
5. **Ressources** : les villes, véhicules, PNJ et décors 3D doivent être fournis (règle du projet : les modèles sont fournis par l'utilisateur ; on signale ce qui manque).
6. **Tests** : aucun test automatisé de gameplay n'existe.

## 3. Ce qui est conservé (critères actifs)

- Les missions se valident réellement en jeu ; les fiches s'appuient sur les données existantes.
- La récompense de s1 n'est pas payée deux fois ; la livraison de s1 exige la discussion avec Aïcha.
- Phaser n'est pas supprimé brutalement.
- Sauvegarde locale conservée ; cloud existant conservé jusqu'à la décision sur Supabase.

## 4. Plan proposé (les étapes 2 à 12 du cahier)

- **Étape 2 – Architecture 3D** : ajouter une route `/city` en R3F qui charge `game/logic.ts` et `game/missions.ts` sans les modifier. Phaser reste sur `/`.
- **Étape 3 – Personnages GLB** : brancher `CharacterStudio` sur le vrai GLB dès qu'il est fourni ; sinon garder le provisoire.
- **Étape 4 – Déplacement** : contrôleur troisième personne (accélération, gravité, collisions de sol).
- **Étape 5 – Douala** : un quartier en R3F, chargé par zones. Décor procédural pour les tests, et bâtiments GLB à fournir.
- **Étapes 6 à 12** : véhicules, missions, carrière, vie sociale, économie, optimisation, sauvegarde et déploiement.

Chaque étape doit finir par : typecheck, tests automatisés (à créer à l'étape 2), contrôle des captures, commit, archive.

## 5. Décisions nécessaires

1. Le rendu principal passe-t-il en 3D progressivement (recommandé) ou reste-t-il 2D ?
2. Backend : FastAPI sur Vercel (fonctions Python) ou API TypeScript existante ?
3. Base : Neon (actuel) ou Supabase comme source de vérité ?
4. Niveau visuel : PS3 demandé maintenant, ou PS2 tant que les vrais modèles manquent ?

## 6. Décisions de l'utilisateur (réponses reçues)

- Rendu : **3D progressive** ; Phaser reste sur la page d'accueil, la ville 3D est sur `/city`.
- Backend : **FastAPI sur Vercel** (à mettre en place avant les services de jeu ; non fait à cette étape).
- Base : **Neon conservé** (pas de migration Supabase pour l'instant).
- Niveau visuel : **qualité PS3 demandée** ; limitée par les modèles fournis.

## 7. Étape 2 réalisée

- `app/city/page.tsx` + `components/city/CityGame.tsx` : scène React Three Fiber (sol, routes, blocs, ombres, brouillard, lumière), décor procédural **de test**, étiqueté comme tel.
- `scripts/check_city.py` : test automatisé PC et téléphone (erreurs de script, canvas, rendu non vide). Résultat : OK.
- `npm run typecheck` : OK.
- Non fait : contrôleur de personnage, GLB de ville, véhicules, PNJ, missions en 3D, FastAPI, Supabase.

## 8. Étapes 3 et 4 réalisées, backend FastAPI

- Backend FastAPI : `api/game/index.py` (route `/api/game/health`, version 0.3.0), `requirements.txt`, `tests/test_game_api.py` (2 tests OK). Déploiement Vercel : la fonction Python n'a pas été déployée ; la convention de routage est à vérifier au premier déploiement.
- Étape 3 (personnage) : la ville utilise le GLB provisoire d'Amara (`amara_provisoire.glb`, clips Idle, Walk, Run). Malik et Noah n'ont pas de GLB : à fournir.
- Étape 4 (contrôleur) : ZQSD / WASD / flèches, Maj = course, Espace = saut (physique seule : le GLB n'a pas de clip de saut), gravité, accélération et décélération, rotation vers la direction, collisions avec les bâtiments (rayon 0,45 m), caméra troisième personne.
- Tests : `scripts/check_city.py` (rendu), `scripts/check_city_controls.py` (marche, course, saut, collision). Hook de test uniquement avec `?test=1`.
- Limite : la simulation suit la cadence d'images ; sur ce serveur sans GPU, elle tourne plus lentement que le temps réel. Les tests attendent donc les conditions plutôt qu'un délai fixe.

## 9. Étape 5 réalisée : quartiers de Douala et chargement par zones

- Six quartiers repris de `game/data.ts` : Centre-ville, Bonanjo, Akwa, Route de l'Ouest, Bonamoussadi, Deido (`components/city/layout.ts`).
- Chargement progressif : un quartier est chargé à moins de 140 m du joueur et déchargé au-delà de 175 m. Les collisions ne prennent en compte que les quartiers chargés.
- HUD : nom du quartier courant.
- Test : `scripts/check_city_districts.py` (Centre → Deido → Centre, chargements et déchargements). OK. Les trois tests de `/city` passent.
- Limites : bâtiments procéduraux de test, sans commerces, logements ni lieux de travail ; disposition géographique approximative (non calée sur une carte réelle de Douala) ; les bâtiments GLB de Douala sont à fournir.

## 10. Dossier Drive « bibliothèque d'assets » (vérifié)

Dossier : `1NmF6qYai2_aZgkzgANAtbrIVGQOqOAOk`. Il contient 12 sous-dossiers (00 à 11) et la documentation.

- **Pas de modèle 3D dans le Drive** : aucun GLB, glTF, FBX ni ZIP. Le fichier `LISEZ-MOI_FR.md` le dit : les binaires ne sont pas inclus et doivent être téléchargés depuis les sources officielles.
- **Utile** : `CATALOGUE_ASSETS.csv/json` (sources, formats, licences), `REGISTRE_LICENCES.txt`, `SOURCES.txt`, `CHECKLIST_TELECHARGEMENT.md`, `LISEZ-MOI_FR.md`.
- **Licences** : Low Poly City Kit (CC0, 207 GLB annoncés, 10 véhicules) ; Quaternius Cars, Public Transport, Buildings, Modular Streets (CC0, FBX/OBJ/BLEND, à convertir en GLB) ; Downtown City MegaKit (CC0, seule une partie gratuite) ; Kuro Street Props (usage commercial autorisé, pas de redistribution brute) ; Poly Haven (CC0) ; Kenney (CC0).
- **Règle du projet** : les modèles 3D sont fournis par l'utilisateur. Je ne télécharge pas les packs de ma propre initiative.
- **Conséquence** : l'étape 6 (véhicules) reste bloquée sur les vrais modèles. Une version de test procédurale est possible, clairement étiquetée.

## 11. Étape 6 et 7 réalisées : véhicules CC0 et conduite

- **Étape 6** : dix GLB CC0 (dépôt « veiculos », `public/assets/city/vehicles/`, voir `LICENCE.md`), garés sur les rues ouest des six quartiers (25 véhicules), échelle réelle par longueur (`components/city/vehicles.ts`), collisions par boîte. Test : `scripts/check_city_vehicles.py`.
- **Étape 7** : monter / descendre avec E (à moins de 3,5 m). Conduite : accélération, freinage, marche arrière, direction (`components/city/drive.ts`, modèle de direction simple). Collisions de la voiture (trois cercles sur son axe) avec bâtiments et véhicules garés. La voiture laissée sur place reste un obstacle. Test : `scripts/check_city_drive.py` (collision mesurée : arrêt à 0,2 m de l'obstacle).
- Limites : pas de physique de pneus, pas de trafic, pas de dégâts ; les modèles n'ont pas de textures ; les véhicules abandonnés sont alignés au quart de tour près (boîte de collision exacte dans ce cas).
- `scripts/check_city.py` : attend maintenant un rendu réel (écart-type ≥ 5, 60 s au plus) au lieu d'un délai fixe de 8 s.

## 12. Étape 8 (missions) : sous-étape A réalisée

- Périmètre choisi : toutes les missions en 3D (réponse utilisateur), découpées en sous-étapes testées.
- **Sous-étape A (faite)** : sauvegarde partagée avec le jeu Phaser (même clé localStorage, synchronisation Neon), tableau des missions (touche J) sur les données `game/data.ts` et la logique `game/missions.ts` (non modifiée), PNJ Kevin, Aïcha et Léa (touche E) avec discussion et sortie au maquis (compteurs `social:<id>:talk|outing`). Acceptation réelle (`startMission`), récompense versée une seule fois. Fichiers : `components/city/session.ts`, `npcs.ts`, `CityPanels.tsx`, `CityGame.tsx`. Test : `scripts/check_city_missions.py` (so2 : acceptée, 2 discussions, réussie, récompense +600 une fois, progression conservée après rechargement).
- **Point à trancher avant la livraison de s1** : la livraison (`completeMission`) verse 3 000 cr, 60 XP et +5 réputation ; la mission s1 verse aussi 60 XP et +5 réputation. XP et réputation sont donc comptés deux fois dans le jeu Phaser. Le critère « récompense de s1 non payée deux fois » n'est pas respecté. Décision en attente.
- **Sous-étapes restantes** : s1 (pickup/livraison, après décision ci-dessus), so1 (sortie Léa, déjà gérée par E), missions de bus, pharmacie, marché, emploi, carrière et véhicules, missions quotidiennes avec expiration.

## 13. Corrections après retour utilisateur (production)

- Constat : pas de menu visible, course avec les bras en arrière.
- Menu : sur téléphone, la touche E n'existe pas, et les PNJ étaient à 30 m du départ. Ajout de boutons à l'écran (Missions, pavé directionnel, Courir, Sauter, action contextuelle « parler à … » / « monter »), PNJ rapprochés (Aïcha à −16 m, Léa à +16 m, Kevin à 8 m). Les boutons envoient les mêmes événements clavier que le clavier.
- Course : le clip Run du GLB provisoire a les bras mal posés. Remplacé par le clip Walk joué plus vite, en attendant le vrai modèle.
- Tests : `check_city_missions.py` (via le bouton tactile), `check_city.py` OK sur PC et téléphone.
- Limite connue : pas de touche physique sur téléphone pour l'orientation de la caméra ; la caméra reste derrière le personnage.
