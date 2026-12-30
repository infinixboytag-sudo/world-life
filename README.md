# WORLD LIFE — Prototype 0.2

**Destins sans frontières.** Un prototype de simulation de vie jouable sur ordinateur et téléphone, construit avec Next.js, React, TypeScript et Phaser.

## Lancer le projet

```bash
npm install
npm run dev
```

Ouvrir `http://localhost:3000`.

```bash
npm run typecheck
npm run build
```

## Ce qui est jouable

- écran d’accueil et sélection d’**Amara**, **Malik** ou **Noah** ;
- trois aptitudes de départ avec des effets dans les systèmes de jeu ;
- emplois, entretiens, salaires, formations et promotions ;
- relations avec Kevin, Léa et Aïcha, repas et événements sociaux ;
- carte de Douala en 2.5D avec déplacements, collisions, PNJ, voiture et Coastline ;
- mission rémunérée en trois étapes : accepter, récupérer le colis, le livrer ;
- portefeuille, énergie, moral, réputation, XP et niveau ;
- boutique **Maison & Mode**, achats, inventaire et équipement visible sur l’avatar ;
- repos à la résidence, carte avec repères et destinations internationales à débloquer ;
- commandes clavier, clic pour marcher/interagir et joystick tactile ;
- sauvegarde automatique locale et reprise de partie après rechargement.

## Commandes

| Action | PC | Téléphone |
| --- | --- | --- |
| Marcher | ZQSD, WASD ou flèches | Joystick |
| Interagir | E ou clic sur un repère | Bouton d’action |
| Inventaire | I | Icône sac |
| Carte | M | Icône carte |
| Pause | Échap | Icône pause |

## Structure

```text
app/                 Next.js, styles globaux et métadonnées
components/          Accueil, sélection, HUD, menus et canvas Phaser
game/                Données, logique pure, sauvegarde et scène Douala
public/              Emplacements pour les futures ressources
```

Les illustrations sont des SVG et des formes Phaser : le prototype ne dépend d’aucune image ou police externe.

## Sauvegarde et déploiement

La sauvegarde du prototype utilise `localStorage` avec la clé `world-life-save-v1`. Elle reste sur l’appareil du joueur.

Le projet est prêt pour un déploiement **Vercel** avec le framework Next.js (`vercel.json` inclus). Pour la prochaine étape cloud, Supabase peut gérer les comptes, la table de progression et la synchronisation entre appareils ; l’authentification et les règles de sécurité sont à configurer avant de brancher le client.

## Prochaines étapes

1. Voyages vers Paris et Tokyo.
2. Logements, décoration et entreprise.
3. Comptes Supabase et sauvegarde cloud.
4. Optimisation mobile et version stable.
