# WORLD LIFE — Feuille de route 0.3

Document de travail. Il part de l'état réel du prototype 0.2 et reprend le cahier des charges proposé, en le découpant en lots livrables.

## 1. État actuel (0.2, en ligne)

Déjà fonctionnel et testé :
- Accueil, sélection de personnage (Amara, Malik, Noah), trois aptitudes de départ.
- Douala en 2.5D : déplacements clavier, clic et joystick tactile, collisions, PNJ, voiture et Coastline.
- Carrière : offres, entretiens, salaires, promotions par rang, formations (Communication, Numérique, Management).
- Vie sociale : Kevin, Léa, Aïcha ; discussions, sorties, soirées.
- Mission de livraison en trois étapes, boutique Maison & Mode, inventaire, repos à la résidence.
- Sauvegarde locale, sauvegarde cloud Neon et restauration par code de synchronisation.

Non encore implémenté : autres villes, transports (hors voiture), véhicules possédés, téléphone virtuel, comptes bancaires, loyers et factures, événements dynamiques, logement, entreprise.

## 2. Principes à respecter

- **Une seule ville complète avant d'en ajouter d'autres.** Douala d'abord, puis le modèle est réutilisé pour Yaoundé, Kribi, Limbe, puis les villes internationales.
- **Aucune fonction factice.** Chaque action modifie réellement l'état du joueur, et l'effet est visible (portefeuille, horaires, garage, carte).
- **Préserver la sauvegarde.** Chaque nouveau champ a une valeur par défaut, pour que les sauvegardes existantes se chargent sans erreur.
- **Contenu configurable.** Villes, missions, emplois et véhicules vivent dans `game/` sous forme de données, pas dans la logique de scène.
- **Mécanique de vol abstraite.** Le « vol de véhicule » est une action de gameplay avec conséquences (alarme, témoins, amende, confiscation, réputation). Aucun détail reproductible n'est implémenté.
- **Vérifier avant de déclarer terminé.** Typecheck, build, parcours Playwright PC et mobile.

## 3. Lots proposés

### Lot 1 — Douala vivante (priorité)

**Tranche 1 livrée :** arrêt de bus central (trajet payant vers Agence Emploi, Maison & Mode, Résidence, Maquis, Marché), achat et équipement du vélo et de la moto, vitesse selon le véhicule, véhicule visible sous le personnage. Testée au navigateur.
**Tranche 2 livrée :** quartiers Bonamoussadi et Deido très éloignés (monde de 5000 px), séparés par la Route de l’Ouest et de la brousse. Arrêts de bus réels (6 arrêts, 150 cr + 75 cr par arrêt supplémentaire, 5 min par arrêt, il faut être à l’arrêt). Conduite : accélération progressive, vitesse réduite hors route, essence (moto), usure, panne. Station du Wouri et Garage de Deido. Points : un par niveau, à répartir entre Conduite et Défense (touche C).
**Tranche 3 livrée :** trafic (7 véhicules) avec collisions véhicule/piéton et voiture/marcheur ; passants qui marchent et tombent sans gravité ; animation du bus le long de l’avenue, avec le joueur à l’intérieur ; rencontres de rue en plusieurs étapes (dialogue, choix, réplique à l’écran, animation de combat non létal, étourdissement et fuite), sons générés et voix du navigateur (français si installé) ; quartiers Bonamoussadi et Deido avec des options à effets (fruits, tam-tam, remède, contrôle de santé).
**Limites connues :** le trafic ne ralentit pas devant le bus ; les voix dépendent des voix françaises installées sur l’appareil ; les rencontres et collisions ont été testées au navigateur sur quelques cas, pas sur tous ; l’équilibrage reste à faire.
**Tranche 4 livrée :** feux au carrefour central (7 s par phase, les voitures attendent sur le rouge), passagers visibles dans le bus pendant le trajet, trois nouvelles rencontres de rue (vendeuse de cartes, faux guide, homme pressé), ambiance sonore de la ville (bruit de fond, klaxons et pétarades, activée au premier clic).
**Limites connues :** les feux ne concernent que l’avenue principale ; le joueur au volant peut brûler un feu sans sanction ; les passagers ne sont pas nommés ; l’équilibrage reste à faire.
**Lot 1 : fonctionnel.** Les points restants (carrefours supplémentaires, sanctions routières, bruits par quartier) relèvent d’un lot de polissage.
**Hypothèse retenue :** achat plutôt que location (point 2 ci-dessous).
- Quartiers : Akwa, Bonanjo, Bonamoussadi, Deido, avec leurs bâtiments interactifs.
- Transports publics : bus et minibus, avec arrêts, ticket et trajet payant.
- Véhicules personnels : vélo et moto, achat et entretien simples.
- Carte et repères mis à jour.

### Lot 2 — Missions et scénario
- Modèle de mission commun : identifiant, objectif, lieu, conditions, récompense, difficulté, statut (disponible, active, réussie, échouée).
- Missions quotidiennes (livraisons, courses), professionnelles, sociales.
- Premier chapitre du scénario « De zéro à une vie de rêve ».

### Lot 3 — Carrière élargie
- Horaires et retards, performance, démission, licenciement.
- Nouveaux métiers : téléconseiller, vendeur, chauffeur, réceptionniste, comptable, technicien.
- Note d'équilibrage : le document indique 100 000 crédits par mois pour un téléconseiller, alors que le salaire actuel d'un livreur est de l'ordre de 2 400 crédits par journée. Les montants doivent être recalculés avant implémentation.

### Lot 4 — Économie et vie quotidienne
- Comptes : liquide, banque, épargne, crédit.
- Loyer, factures, dépenses alimentaires, besoins (faim, hygiène, santé).
- Solution de secours pour qu'un joueur ne reste jamais bloqué.

### Lot 5 — Téléphone virtuel
- Applications : emploi, banque, missions, carte, messages, contacts, boutique, garage, agenda, succès.
- Ouvert depuis le HUD, réutilisant les données des lots précédents.

### Lot 6 — Autres villes et voyages
- Yaoundé, Kribi, Limbe, puis Paris, Dubaï, Tokyo.
- Déblocage progressif par argent, documents et réputation.

### Lot 7 — Polissage
- Animations, sons, PNJ plus réactifs, optimisation mobile.

## 4. Points à trancher avec vous

1. Par quel lot commencer ? Recommandation : Lot 1, puis Lot 2.
2. Véhicules : faut-il démarrer par l'achat de vélo et moto, ou par le système de location ?
3. Les noms de lieux réels (Akwa, Bonanjo, etc.) sont utilisés comme décor fictif. Confirmez-vous ce choix ?

## 5. Note technique

Le document mentionne Supabase. Le projet utilise désormais **Neon** (via Vercel) pour la sauvegarde cloud. Je conserve Neon, sauf décision contraire de votre part.

## Lot 2 — statut (missions et scénario)

- Implémenté : modèle commun de mission (id, objectif, lieu, récompense, difficulté, statut), missions quotidiennes (d1–d3), de carrière (c1) et sociales (so1, so2), chapitre 1 « De zéro à une vie de rêve » (s1–s5), limite de 3 missions actives.
- Vérifié : typecheck et build sans erreur ; tests logiques Node (déblocage dans l'ordre, livraison qui valide s1, expiration quotidienne, plafond de 3) ; test navigateur Playwright : modal des missions (touche J), acceptation de « Courses au marché », toast de confirmation, aucune erreur de page.
- Limites connues :
  - s1 dit « Parle à Aïcha » mais son objectif ne compte que la livraison : l'étape de discussion n'est pas imposée.
  - d2 : la clé `district:deido:remede` correspond au code, mais n'a pas été vérifiée jusqu'au bout dans le navigateur (achat réel à la pharmacie de Deido).
  - Compteurs du bus et de la livraison non vérifiés en partie de jeu complète.

## Lot 2 — personnages et s1 (ajouts)

- Personnages : `PERSONNAGES.md` (fiches détaillées d'Amara, Malik, Noah, d'Aïcha, Kevin, Léa et des PNJ récurrents).
- Dialogues par palier de relation (`SOCIAL_LINES` dans `game/data.ts`, affichés dans le menu social). Chaque discussion passe à la réplique suivante du palier.
- s1 « Première livraison » : la livraison exige désormais une discussion avec Aïcha depuis le dialogue de livraison (condition `requires`, comptée depuis le lancement de la mission). La livraison est refusée sans discussion.
- Correction : la récompense de s1 n'ajoute plus de crédits en plus du paiement de la livraison (3 000 cr versés une seule fois ; XP et réputation conservés).
- Vérifié sur un serveur local : livraison refusée sans discussion, puis succès après discussion, paiement unique, s2 débloquée.
- Limite : la progression de carrière (c1) a été testée avec un rang fixé à 2, pas par le travail.

## Lot 3 — carrière élargie (statut)

- Échelle de salaires retenue (choix utilisateur) : échelle intermédiaire. Livreur 1 200 cr, Vendeur 1 400, Téléconseiller 1 000, Réceptionniste 1 600, Chauffeur 2 000, Assistant mode 1 800, Technicien digital 3 500 (était 2 400), Comptable 4 000 cr par journée, avant le bonus de rang (+35 % par rang).
- Nouveaux métiers avec entretien : Téléconseiller, Vendeur, Chauffeur, Réceptionniste, Comptable (Technicien existait déjà).
- Performance (0–100, départ 50, +3 par journée à l'heure) et retards : une journée commencée avec une humeur inférieure à 40 compte comme retard (salaire −20 %, performance −10).
- Licenciement automatique : performance à 0 ou trois retards (réputation −5).
- Démission volontaire (réputation −2).
- Vérifié sur la version locale : embauche, deux retards puis troisième retard = licenciement, démission, embauche d'un Vendeur.
- Non fait dans ce lot : horaires détaillés (créneaux par journée), gestion d'une journée de repos, et réglage fin des retards selon l'heure réelle du jeu.

## Lot 8 — Passage en 3D (en cours)

- Choix utilisateur : rendu PS3 réaliste, vue de dessus 3D, jeu entier converti en 3D.
- Prototype : route `/3d` (Three.js, `components/Prototype3D.tsx`). Bonanjo avec route, trottoirs, bâtiments, arbres, arrêt de bus, ombres douces et un personnage contrôlable. Matériaux procéduraux uniquement (aucun modèle ni texture externe).
- Limites : pas encore de véhicules, PNJ, bus, missions ni interactions. La vue PS3 demande des modèles et textures de qualité, à fournir ou à créer.
- Étapes restantes : (1) portage de la scène Phaser vers la 3D (déplacements, interactions, véhicules, bus) ; (2) PNJ, trafic et collisions ; (3) rendu final et optimisation mobile.

## Lot 9 — Character Studio 3D (en cours)

- Phase 1 (audit) : Next 16.5, React 19.3, Phaser 3.90 (jeu 2D actuel), Three.js 0.170 (prototype `/3d`). Aucun fichier .glb dans le projet. Supabase n'était pas encore utilisé dans le code. La sauvegarde cloud passe par `app/api/save`.
- Phase 2 (outils) : ajout de @react-three/fiber 9 et @react-three/drei 10, compatibles avec React 19 et Three.js 0.170. Typecheck sans erreur.
- Choix utilisateur : les modèles GLB sont fournis par l'utilisateur ; Supabase est ajouté pour les comptes joueurs ; on construit le studio d'abord avec un personnage provisoire clairement marqué comme tel.
- Phases suivantes : 3 (studio avec personnage provisoire), 4 (animations : idle, walk, run, sprint, jump, turn, sit, stand, talk, phone, dance, work, sleep, drive), 5 (vêtements modulaires), 6 (Malik et Noah), 7 (sauvegarde locale puis Supabase), 8 (tests PC et téléphone, déploiement).

### Lot 9 — Phase 3 (kit Drive intégré, modèle absent)

- Kit Drive intégré : `app/character-studio/page.tsx`, `components/character-studio/CharacterStudio.tsx`, `scripts/validate-glb.mjs`. Le dossier `public/assets/characters/amara/` est prévu pour `amara.glb`, qui n'a PAS encore été fourni.
- Comportement actuel de `/character-studio` sans GLB : message « Fichier absent » (HTTP 404 vérifié en dev). Aucun mannequin n'est affiché comme personnage final.
- Ce qui est en place dans le code : sélection de tenue (Casual, Professionnelle, Voyage) par visibilité des pièces `Outfit_*`, bascule des accessoires `Acc_*`, boutons d'animation lus depuis le GLB, OrbitControls (zoom et rotation).
- Non fait : aperçu réel, tests PC et téléphone (impossible sans GLB), animations Sprint, Jump, Sit, Stand, Phone, Dance, Work, Sleep, Drive (le validateur n'exige que Idle, Walk, Run, Turn, Talk).
- Vérifié : `npm run typecheck` sans erreur ; `validate-glb.mjs` échoue sur fichier absent, comme attendu.
- Prochaine étape : déposer `amara.glb` dans `public/assets/characters/amara/`, lancer `node scripts/validate-glb.mjs`, puis tester sur PC et téléphone.

### Lot 9 — Phase 3 bis (personnages PS2 provisoires)

- amara.glb toujours absent du Drive (dossier `amara` : LISEZ-MOI.txt et AMARA.md seulement). Le studio affiche donc des personnages provisoires PS2 construits dans le code, avec bandeau « MODÈLE PROVISOIRE ».
- Trois personnages : Amara, Malik, Noah (`components/character-studio/characters.ts`). Couleurs et coiffures d'après les planches du Drive (`personnage 3D`).
- Tenues : Amara « Voyage », Malik « Casual », Noah « Professionnelle » viennent des planches. Les autres tenues sont des propositions marquées « (à valider) ».
- Animations codées : Idle, Walk, Run, Turn, Talk, Dance, Sit, Phone. Sprint, Jump, Drive, Work et Sleep ne sont pas faits.
- Vérifié : typecheck sans erreur ; captures PC et téléphone de Amara, Malik et Noah dans Chromium ; aucune erreur de script (seul le 404 du GLB absent).
- Non vérifié : animations en mouvement fluide sur téléphone réel ; le rendu PS2 reste volontairement simple.
- Quand amara.glb arrivera, le studio le chargera à la place de ce rendu provisoire.

### Lot 9 — Phase 3 ter (GLB provisoire généré)

- Demande : obtenir un GLB sans le fichier du Drive. Choix retenu : export du personnage PS2 du code.
- Fichier : `public/assets/characters/amara/amara_provisoire.glb` (0,39 Mo, 18 os, 8 clips : Idle, Walk, Run, Turn, Talk, Dance, Sit, Phone). Il n'est PAS amara.glb et n'est PAS le design final d'Amara.
- Script : `scripts/build-provisoire-glb.mjs` (régénère le fichier). Validateur : OK.
- Vérifié : le GLB s'affiche (copie temporaire en amara.glb, supprimée ensuite), squelette déformé, clip Walk animé.
- Corrigé : boucles d'oreilles au niveau de la tête ; bracelet et montre aux poignets.
- Problèmes connus : la tête est un cube dans le GLB ; en mode GLB le studio affiche une erreur React « unmount » (chemin du kit, non corrigé) ; le GLB ne contient pas les vraies pièces de AMARA.md.

### Lot 9 — Phase 3 quater (corrections du GLB provisoire)

- Tête du GLB remplacée par une sphère ; boucles d'oreilles fusionnées en une seule pièce (un seul bouton).
- Erreur React « unmount » du chemin GLB corrigée : le fallback `Html` de Suspense a été retiré (vérifié en navigateur, plus d'erreur).
- `amara.glb` toujours absent du Drive. Le studio reste en mode provisoire.

### Lot 9 — Outil Python

- `scripts/inspect_glb.py` : inspecteur GLB en Python. Contrôle le budget de AMARA.md (triangles, taille), les clips et les noms imposés, et signale l'absence de textures PBR.
- Résultat sur `amara_provisoire.glb` : 788 triangles (sous le budget, normal pour un rendu PS2), 0,39 Mo, 8 clips, noms conformes, aucune texture.

### Lot 9 — Phase 4 (Python : poids, textures, contrôle des captures)

Choix : on reste en PS2 (le style PS2 n'est pas bloqué). Pas de passage en rendu PS3.

- `scripts/glb_tools.py audit|fix|textures` :
  - audit : poids valides (somme 1, index d'os corrects), matrices de liaison identiques.
  - fix : 50 squelettes dupliqués ramenés à 1 ; poids mélangés (max 50 %, rayon 7 cm) près de 5 articulations.
  - textures : albédo + rugosité procédurales, 128 px, filtrage NEAREST, conversion linéaire → sRGB (correction d'un bug : les couleurs étaient trop sombres).
  - Reconstruction reproductible : `fix` sur la version d'origine, puis `textures`.
- `scripts/check_captures.py` : contrôle avant commit (erreurs de script, canvas non vide, animation Walk, bandeau provisoire). PC et téléphone. Résultat : OK dans les deux modes (provisoire et GLB).
- `scripts/inspect_glb.py` : message des textures rendu dynamique.
- Écarts à AMARA.md : textures 128 px au lieu de 1024–2048 (choix PS2) ; lissage limité à 5 pièces ; un seul os par sommet sauf aux articulations.
- Visible à corriger : la mèche de cheveux couvre le front.

### Next-gen 3D — Étapes 1 et 2

- Audit : voir `AUDIT-NEXT-GEN.md`.
- Décisions : 3D progressive (`/city`), FastAPI sur Vercel (à faire), Neon conservé, qualité PS3 visée.
- Étape 2 : route `/city` en R3F avec décor procédural de test, `scripts/check_city.py` OK.

### Next-gen — Étapes 3 et 4 + backend FastAPI

- `api/game/index.py` (FastAPI, `/api/game/health`), `tests/test_game_api.py` : 2 tests OK. Déploiement Vercel Python non encore vérifié.
- `/city` : contrôleur de personnage (GLB provisoire Amara), collisions, caméra. `scripts/check_city_controls.py` : OK.

### Next-gen — Étape 5

- `/city` : six quartiers réels (Centre-ville, Bonanjo, Akwa, Route de l'Ouest, Bonamoussadi, Deido), chargés à la distance. `scripts/check_city_districts.py` : OK.
- Décor de test seulement ; bâtiments GLB de Douala à fournir.
