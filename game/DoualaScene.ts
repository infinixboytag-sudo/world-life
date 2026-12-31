import * as Phaser from "phaser";
import { BUS_PATH_Y, BUS_STOPS, BUS_STOP_BY_ID, CHARACTER_BY_ID, ITEM_BY_ID, LOCATIONS, VEHICLE_BY_ID, WORLD } from "./data";
import { sfx } from "./sfx";
import { isVehicleOperational } from "./logic";
import type { CrashKind, EncounterChoice, EncounterOutcome, NearbyInfo, PlayerState } from "./types";

// Road bands where a vehicle keeps its full speed; elsewhere it slows down.
const onRoad = (x: number, y: number) => (y >= 620 && y <= 850) || (y >= 1130 && y <= 1300) || (x >= 920 && x <= 1080);

// Walking distance (px) between street encounters, and the chance of one when reached.
const ENCOUNTER_EVERY = 900;
const ENCOUNTER_CHANCE = 0.35;
// Distance (px) between two fuel/wear updates sent to the React state.
const DRIVE_TICK = 300;

interface Interactable {
  id: string;
  name: string;
  action: string;
  x: number;
  y: number;
  radius: number;
}

interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface AvatarPalette {
  skin: string;
  hair: string;
  outfit: string;
  secondary: string;
}

interface Marker {
  container: Phaser.GameObjects.Container;
  text: Phaser.GameObjects.Text;
  background: Phaser.GameObjects.Arc;
  baseY: number;
}

interface Car {
  container: Phaser.GameObjects.Container;
  speed: number;
  direction: number;
  y: number;
  hitCooldown: number;
}

type Step = { targets: unknown; duration: number; onStart?: () => void; onComplete?: () => void; [key: string]: unknown };

interface Pedestrian {
  container: Phaser.GameObjects.Container;
  baseX: number;
  baseY: number;
  range: number;
  speed: number;
  direction: number;
  cooldown: number;
  down: boolean;
}

const color = (hex: string) => Phaser.Display.Color.HexStringToColor(hex).color;
const distance = (x1: number, y1: number, x2: number, y2: number) => Math.hypot(x2 - x1, y2 - y1);

export default class DoualaScene extends Phaser.Scene {
  public initialState!: PlayerState;
  public onInteraction: (id: string) => void = () => undefined;
  public onNearbyChange: (nearby: NearbyInfo | null) => void = () => undefined;
  public onDrive: (pixels: number) => void = () => undefined;
  public onEncounter: () => void = () => undefined;
  public onCrash: (kind: CrashKind) => void = () => undefined;
  private velocity = 0;
  private driven = 0;
  private walked = 0;
  private operational = false;
  private pedestrians: Pedestrian[] = [];
  private riding = false;
  private attacker?: Phaser.GameObjects.Container;
  private stepDistance = 0;
  private crashCooldown = 0;
  private lightPoles: Phaser.GameObjects.Arc[] = [];
  private lightRedNow: boolean | null = null;

  private state!: PlayerState;
  private player!: Phaser.GameObjects.Container;
  private playerVisual?: Phaser.GameObjects.Container;
  private playerSignature = "";
  private obstacles: Obstacle[] = [];
  private interactables: Interactable[] = [];
  private markers = new Map<string, Marker>();
  private cars: Car[] = [];
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {};
  private target: { x: number; y: number } | null = null;
  private pendingInteraction: string | null = null;
  private joystick = { x: 0, y: 0 };
  private uiBlocked = false;
  private moving = false;
  private facingLeft = false;
  private nearbyKey = "";
  private waypoint?: Phaser.GameObjects.Container;
  private vehicleVisual?: Phaser.GameObjects.Container;
  private vehicleId: string | null = null;
  private packageObject?: Phaser.GameObjects.Container;

  constructor() {
    super("Douala");
  }

  public create() {
    this.state = this.initialState;
    this.cameras.main.setBounds(0, 0, WORLD.width, WORLD.height);
    this.cameras.main.setBackgroundColor("#b8d8b0");
    this.createWorld();
    this.createInteractables();
    this.createNpcs();
    this.createPlayer();
    this.createCars();
    this.createTrafficLights();
    this.createWaypoint();
    this.setupInput();
    this.syncState(this.state);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.setZoom(this.scale.width < 800 ? 0.82 : 1);
    this.scale.on("resize", this.handleResize, this);
  }

  private createWorld() {
    const ground = this.add.graphics().setDepth(0);
    ground.fillStyle(0xb8d8b0, 1).fillRect(0, 0, WORLD.width, WORLD.height);
    ground.fillStyle(0xd8e6cf, 1).fillRect(0, 0, 890, 620);
    ground.fillStyle(0xd8e6cf, 1).fillRect(1120, 0, 880, 620);
    ground.fillStyle(0xd8e6cf, 1).fillRect(0, 850, 890, 280);
    ground.fillStyle(0xd8e6cf, 1).fillRect(1120, 850, 880, 280);

    // Sidewalks sit below the roads, giving the city a clear 2.5D structure.
    ground.fillStyle(0xeee7d8, 1).fillRect(0, 620, WORLD.width, 230);
    ground.fillStyle(0xeee7d8, 1).fillRect(890, 0, 230, WORLD.height);
    ground.fillStyle(0xeee7d8, 1).fillRect(0, 1130, WORLD.width, 170);
    ground.fillStyle(0x59636e, 1).fillRect(0, 650, WORLD.width, 170);
    ground.fillStyle(0x59636e, 1).fillRect(920, 0, 170, WORLD.height);
    ground.fillStyle(0x59636e, 1).fillRect(0, 1160, WORLD.width, 120);

    // Road markings.
    ground.fillStyle(0xf4d35e, 0.9);
    for (let x = 30; x < WORLD.width; x += 130) {
      if (x > 880 && x < 1120) continue;
      ground.fillRect(x, 730, 66, 5);
    }
    for (let y = 30; y < WORLD.height; y += 130) {
      if (y > 620 && y < 840) continue;
      ground.fillRect(1000, y, 5, 66);
    }
    for (let x = 30; x < WORLD.width; x += 130) ground.fillRect(x, 1215, 66, 4);

    // Crosswalks at the main intersection.
    ground.fillStyle(0xf4f1e8, 0.85);
    for (let i = 0; i < 6; i += 1) {
      ground.fillRect(900 + i * 30, 632, 16, 18);
      ground.fillRect(900 + i * 30, 820, 16, 18);
      ground.fillRect(902, 650 + i * 27, 18, 15);
      ground.fillRect(1090, 650 + i * 27, 18, 15);
    }

    // Park and pedestrian paths.
    ground.fillStyle(0x8fc9a3, 1).fillRect(1140, 880, 140, 210);
    ground.fillStyle(0xf4e8c1, 1).fillRect(1190, 880, 38, 210);
    ground.fillStyle(0xf4e8c1, 1).fillRect(1140, 960, 140, 34);
    ground.fillStyle(0x6b4f2a, 1).fillRect(1208, 930, 8, 42);
    ground.fillStyle(0x2a9d8f, 1).fillCircle(1212, 920, 34);
    ground.fillStyle(0x80ed99, 1).fillCircle(1198, 908, 22);

    // Coastline.
    ground.fillStyle(0xe8d8a8, 1).fillRect(0, 1280, WORLD.width, 40);
    ground.fillStyle(0x2a9d8f, 1).fillRect(0, 1320, WORLD.width, 80);
    ground.fillStyle(0xa5d8ff, 0.55);
    for (let x = 30; x < WORLD.width; x += 180) ground.fillRect(x, 1350 + (x % 3) * 8, 100, 4);

    this.addBuilding(ground, 300, 300, 330, 190, "#f4d35e", "#d99a2b", "STUDIO NOMAD");
    this.addBuilding(ground, 680, 300, 180, 170, "#a5d8ff", "#6c8ebf", "AGENCE EMPLOI");
    this.addBuilding(ground, 1320, 290, 350, 190, "#e76f51", "#c85338", "MAISON & MODE");
    this.addBuilding(ground, 300, 880, 300, 180, "#6c63ff", "#5147d9", "RÉSIDENCE WOURI");
    this.addBuilding(ground, 680, 880, 180, 170, "#f4d35e", "#d99a2b", "MAQUIS WOURI");
    this.addBuilding(ground, 1320, 850, 360, 180, "#80ed99", "#2a9d8f", "MARCHÉ CENTRAL");
    this.addBuilding(ground, 1660, 880, 260, 180, "#a5d8ff", "#6c8ebf", "AÉROPORT");

    // Bonamoussadi (north-east) and Deido (south-east): separate districts, far from the centre.
    ground.fillStyle(0xd8e6cf, 1).fillRect(2600, 0, 800, 620);
    ground.fillStyle(0xd8e6cf, 1).fillRect(2600, 850, 800, 280);
    ground.fillStyle(0xd8e6cf, 1).fillRect(4300, 0, 700, 620);
    ground.fillStyle(0xd8e6cf, 1).fillRect(4300, 850, 700, 280);
    // Wild grass and open fields between districts: no buildings, only trees.
    ground.fillStyle(0x9ccf8f, 0.55).fillRect(2000, 0, 600, 620);
    ground.fillStyle(0x9ccf8f, 0.55).fillRect(3400, 0, 900, 620);
    ground.fillStyle(0x9ccf8f, 0.55).fillRect(2000, 850, 600, 280);
    ground.fillStyle(0x9ccf8f, 0.55).fillRect(3400, 850, 900, 280);
    // Sidewalk kerbs along the route de l’Ouest.
    ground.fillStyle(0xeee7d8, 1).fillRect(2000, 620, 3000, 230);

    this.addBuilding(ground, 2200, 300, 220, 170, "#f4a261", "#c77d3f", "STATION DU WOURI");
    this.addBuilding(ground, 2820, 300, 320, 180, "#ffb703", "#d99a2b", "MARCHÉ BONAMOUSSADI");
    this.addBuilding(ground, 4300, 880, 320, 170, "#80ed99", "#2a9d8f", "PHARMACIE DEIDO");
    this.addBuilding(ground, 4680, 880, 260, 170, "#6c8ebf", "#4a6a9a", "GARAGE DE DEIDO");

    [[2100, 560], [2500, 1000], [3300, 1040], [3700, 560], [4200, 1020], [4950, 560]].forEach(([x, y], i) => this.addTree(ground, x, y, 0.9 + (i % 3) * 0.1));
    [[2350, 1300], [3600, 1300], [4900, 1300]].forEach(([x, y]) => this.addPalm(ground, x, y, 0.95));

    this.add.text(3300, 330, "BONAMOUSSADI", { fontFamily: "Arial", fontSize: "16px", color: "#f4f1e8", fontStyle: "bold" })
      .setOrigin(0.5).setAlpha(0.5).setDepth(1);
    this.add.text(4470, 835, "DEIDO", { fontFamily: "Arial", fontSize: "16px", color: "#f4f1e8", fontStyle: "bold" })
      .setOrigin(0.5).setAlpha(0.5).setDepth(1);
    this.add.text(3000, 1010, "ROUTE DE L’OUEST · BROUSSE", { fontFamily: "Arial", fontSize: "14px", color: "#0b1220", fontStyle: "bold" })
      .setOrigin(0.5).setAlpha(0.35).setDepth(1);

    this.addTree(ground, 180, 560, 1.1);
    this.addTree(ground, 850, 600, 0.9);
    this.addTree(ground, 1240, 540, 1.0);
    this.addTree(ground, 1810, 560, 1.1);
    this.addTree(ground, 180, 1080, 1.0);
    this.addTree(ground, 640, 1080, 1.1);
    this.addTree(ground, 1190, 930, 0.75);
    this.addPalm(ground, 90, 1300, 1.0);
    this.addPalm(ground, 560, 1300, 0.85);
    this.addPalm(ground, 1240, 1300, 1.0);
    this.addPalm(ground, 1900, 1300, 0.9);

    this.add.text(120, 710, "RUE DE BONANJO", { fontFamily: "Arial", fontSize: "18px", color: "#f4f1e8", fontStyle: "bold" })
      .setAlpha(0.42).setDepth(1);
    this.add.text(1020, 300, "RUE\nDU WOURI", { fontFamily: "Arial", fontSize: "16px", color: "#f4f1e8", fontStyle: "bold", align: "center" })
      .setOrigin(0.5).setAlpha(0.42).setDepth(1);
    this.add.text(1190, 1010, "PLACE\nDU WOURI", { fontFamily: "Arial", fontSize: "12px", color: "#0b1220", fontStyle: "bold", align: "center" })
      .setOrigin(0.5).setAlpha(0.55).setDepth(2);
  }

  private addBuilding(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, roof: string, wall: string, label: string) {
    g.fillStyle(0x0b1220, 0.18).fillRect(x + 18, y + 18, w + 34, h + 34);
    g.fillStyle(color(wall), 1).fillRect(x, y, w, h);
    g.fillStyle(color(wall), 1).fillPoints([
      new Phaser.Geom.Point(x + w, y), new Phaser.Geom.Point(x + w + 34, y - 24),
      new Phaser.Geom.Point(x + w + 34, y + h - 24), new Phaser.Geom.Point(x + w, y + h),
    ], true);
    g.fillStyle(color(roof), 1).fillPoints([
      new Phaser.Geom.Point(x, y), new Phaser.Geom.Point(x + 34, y - 24),
      new Phaser.Geom.Point(x + w + 34, y - 24), new Phaser.Geom.Point(x + w, y),
    ], true);
    g.fillStyle(0x18263b, 1).fillRect(x + w / 2 - 22, y + h - 58, 44, 58);
    g.fillStyle(0xa5d8ff, 0.9).fillRect(x + 28, y + 34, 58, 44);
    g.fillStyle(0xa5d8ff, 0.9).fillRect(x + w - 86, y + 34, 58, 44);
    g.fillStyle(0xf4f1e8, 0.8).fillRect(x + w / 2 - 30, y + h - 70, 60, 5);
    this.obstacles.push({ x: x - 4, y: y - 28, width: w + 42, height: h + 32 });
    this.add.text(x + w / 2, y + h / 2 - 4, label, {
      fontFamily: "Arial", fontSize: w < 300 ? "12px" : "14px", color: "#ffffff", fontStyle: "bold", align: "center",
    }).setOrigin(0.5).setDepth(2);
  }

  private addTree(g: Phaser.GameObjects.Graphics, x: number, y: number, scale: number) {
    g.fillStyle(0x6b4f2a, 1).fillRect(x - 5 * scale, y - 20 * scale, 10 * scale, 42 * scale);
    g.fillStyle(0x2a9d8f, 1).fillCircle(x, y - 34 * scale, 30 * scale);
    g.fillStyle(0x80ed99, 0.85).fillCircle(x - 18 * scale, y - 42 * scale, 22 * scale);
    g.fillStyle(0x1d7a68, 0.8).fillCircle(x + 20 * scale, y - 38 * scale, 24 * scale);
  }

  private addPalm(g: Phaser.GameObjects.Graphics, x: number, y: number, scale: number) {
    g.fillStyle(0x6b4f2a, 1).fillRect(x - 5 * scale, y - 70 * scale, 10 * scale, 90 * scale);
    g.fillStyle(0x2a9d8f, 1);
    g.fillCircle(x - 28 * scale, y - 76 * scale, 25 * scale);
    g.fillCircle(x + 28 * scale, y - 76 * scale, 25 * scale);
    g.fillCircle(x, y - 94 * scale, 28 * scale);
    g.fillStyle(0x80ed99, 0.75).fillCircle(x - 8 * scale, y - 88 * scale, 18 * scale);
  }

  private createInteractables() {
    const stopItems = BUS_STOPS.map((stop) => ({ id: stop.id, name: stop.name, action: "Prendre le bus", x: stop.x, y: stop.y, radius: 120 }));
    this.interactables = [
      ...LOCATIONS.map((location) => ({
        id: location.id,
        name: location.name,
        action: location.id === "aicha" ? "Parler" : location.id === "boutique" ? "Entrer" : location.id === "maison" ? "Se reposer" : location.id === "kevin" ? "Vie sociale" : location.id === "emploi" ? "Postuler" : location.id === "restaurant" ? "Manger" : location.id === "station" ? "Faire le plein" : location.id === "garage" ? "Réviser" : "Explorer",
        x: location.x,
        y: location.y,
        radius: 105,
      })),
      ...stopItems,
    ];

    const markerData: Record<string, { text: string; color: number }> = {
      aicha: { text: "!", color: 0xf4d35e },
      boutique: { text: "$", color: 0x80ed99 },
      kevin: { text: "i", color: 0xa5d8ff },
      emploi: { text: "J", color: 0xa5d8ff },
      restaurant: { text: "R", color: 0xf4d35e },
      maison: { text: "H", color: 0x6c63ff },
      marche: { text: "!", color: 0xf4d35e },
      aeroport: { text: "P", color: 0xa5d8ff },
      station: { text: "E", color: 0xf4a261 },
      garage: { text: "R", color: 0x6c8ebf },
      bonamoussadi: { text: "i", color: 0xffb703 },
      deido: { text: "i", color: 0x80ed99 },
      ...Object.fromEntries(BUS_STOPS.map((stop) => [stop.id, { text: "B", color: 0x80ed99 }])),
    };
    Object.entries(markerData).forEach(([id, data], index) => {
      const item = this.interactables.find((interactable) => interactable.id === id);
      if (!item) return;
      const background = this.add.circle(0, 0, 22, data.color).setStrokeStyle(3, 0x0b1220, 0.35);
      const text = this.add.text(0, 1, data.text, { fontFamily: "Arial", fontSize: "22px", color: "#0b1220", fontStyle: "bold" }).setOrigin(0.5);
      const container = this.add.container(item.x, item.y - 74, [background, text]).setDepth(30);
      this.markers.set(id, { container, text, background, baseY: item.y - 74 });
      container.setData("index", index);
    });

    this.packageObject = this.add.container(1500, 1060, [
      this.add.rectangle(0, 0, 42, 32, 0xd98e32).setStrokeStyle(3, 0x6b4f2a),
      this.add.rectangle(0, -4, 44, 7, 0xf4d35e),
      this.add.text(0, 20, "COLIS", { fontFamily: "Arial", fontSize: "10px", color: "#0b1220", fontStyle: "bold" }).setOrigin(0.5),
    ]).setDepth(25);
  }

  private createNpcs() {
    const npcs: Array<{ id: string; x: number; y: number; palette: AvatarPalette; name?: string }> = [
      { id: "aicha", x: 465, y: 550, name: "AÏCHA", palette: { skin: "#7a4a32", hair: "#171717", outfit: "#f4d35e", secondary: "#315b7d" } },
      { id: "boutique", x: 1495, y: 550, name: "LÉA", palette: { skin: "#8c5a3c", hair: "#202020", outfit: "#e76f51", secondary: "#172554" } },
      { id: "kevin", x: 1210, y: 1000, name: "KEVIN", palette: { skin: "#5b3526", hair: "#151515", outfit: "#2a9d8f", secondary: "#e9c46a" } },
      { id: "emploi", x: 775, y: 550, name: "M. BERNARD", palette: { skin: "#8c5a3c", hair: "#202020", outfit: "#a5d8ff", secondary: "#172554" } },
      { id: "restaurant", x: 775, y: 1120, name: "MAMAN CLE", palette: { skin: "#7a4a32", hair: "#171717", outfit: "#f4d35e", secondary: "#e76f51" } },
      { id: "vendor", x: 1580, y: 1100, palette: { skin: "#8c5a3c", hair: "#202020", outfit: "#80ed99", secondary: "#315b7d" } },
      { id: "ambient-1", x: 700, y: 700, palette: { skin: "#7a4a32", hair: "#171717", outfit: "#a5d8ff", secondary: "#172554" } },
      { id: "ambient-2", x: 1240, y: 580, palette: { skin: "#5b3526", hair: "#151515", outfit: "#f4d35e", secondary: "#202a44" } },
      { id: "ambient-3", x: 850, y: 700, palette: { skin: "#8c5a3c", hair: "#202020", outfit: "#6c63ff", secondary: "#172554" } },
      { id: "ambient-4", x: 2750, y: 880, palette: { skin: "#5b3526", hair: "#151515", outfit: "#e76f51", secondary: "#172554" } },
      { id: "ambient-5", x: 3600, y: 615, palette: { skin: "#7a4a32", hair: "#171717", outfit: "#2a9d8f", secondary: "#e9c46a" } },
      { id: "ambient-6", x: 4050, y: 880, palette: { skin: "#8c5a3c", hair: "#202020", outfit: "#f4d35e", secondary: "#315b7d" } },
    ];
    npcs.forEach((npc) => {
      const avatar = this.createAvatar(npc.palette, [], 1).setDepth(npc.y);
      avatar.setPosition(npc.x, npc.y);
      if (npc.id.startsWith("ambient-")) {
        this.pedestrians.push({ container: avatar, baseX: npc.x, baseY: npc.y, range: 110 + (this.pedestrians.length % 3) * 40, speed: 30 + (this.pedestrians.length % 4) * 8, direction: this.pedestrians.length % 2 ? 1 : -1, cooldown: 0, down: false });
      }
      if (npc.name) {
        this.add.text(npc.x, npc.y - 82, npc.name, { fontFamily: "Arial", fontSize: "11px", color: "#0b1220", fontStyle: "bold" })
          .setOrigin(0.5).setDepth(31).setBackgroundColor("#f4f1e8").setPadding({ x: 5, y: 3 });
      }
    });
  }

  private createPlayer() {
    this.player = this.add.container(this.state.position.x, this.state.position.y).setDepth(100);
    this.rebuildPlayerVisual();
    this.playerSignature = this.signature();
    this.cameras.main.centerOn(this.player.x, this.player.y);
  }

  private signature() {
    return `${this.state.characterId}:${[...this.state.equipped].sort().join(",")}`;
  }

  private rebuildPlayerVisual() {
    if (this.playerVisual) this.playerVisual.destroy();
    const character = CHARACTER_BY_ID[this.state.characterId];
    const palette: AvatarPalette = { skin: character.colors.skin, hair: character.colors.hair, outfit: character.colors.outfit, secondary: character.colors.secondary };
    this.playerVisual = this.createAvatar(palette, this.state.equipped, 1.08);
    this.player.add(this.playerVisual);
  }

  private createAvatar(palette: AvatarPalette, equipped: string[], scale: number) {
    const container = this.add.container(0, 0);
    const topItem = equipped.map((id) => ITEM_BY_ID[id]).find((item) => item?.slot === "top");
    const bagItem = equipped.map((id) => ITEM_BY_ID[id]).find((item) => item?.slot === "bag");
    const shoesItem = equipped.map((id) => ITEM_BY_ID[id]).find((item) => item?.slot === "shoes");
    const accessoryItem = equipped.map((id) => ITEM_BY_ID[id]).find((item) => item?.slot === "accessory");
    const topColor = topItem?.color ?? palette.outfit;

    container.add(this.add.ellipse(0, 28, 46, 13, 0x0b1220, 0.25));
    container.add(this.add.rectangle(-10, 12, 9, 25, color(palette.secondary)));
    container.add(this.add.rectangle(10, 12, 9, 25, color(palette.secondary)));
    container.add(this.add.rectangle(-11, 27, 15, 7, color(shoesItem?.color ?? "#f4f1e8")));
    container.add(this.add.rectangle(11, 27, 15, 7, color(shoesItem?.color ?? "#f4f1e8")));
    container.add(this.add.rectangle(-23, -7, 8, 28, color(palette.skin)));
    container.add(this.add.rectangle(23, -7, 8, 28, color(palette.skin)));
    container.add(this.add.rectangle(0, -7, 38, 40, color(topColor)));
    container.add(this.add.rectangle(0, -29, 13, 12, color(palette.skin)));
    container.add(this.add.circle(0, -43, 19, color(palette.hair)));
    container.add(this.add.circle(0, -36, 17, color(palette.skin)));
    container.add(this.add.rectangle(0, -51, 34, 12, color(palette.hair)));
    container.add(this.add.circle(-6, -37, 2.2, 0x171717));
    container.add(this.add.circle(6, -37, 2.2, 0x171717));
    container.add(this.add.rectangle(0, -29, 10, 2, 0x4b281d));

    if (bagItem) {
      container.add(this.add.rectangle(23, 2, 17, 21, color(bagItem.color)).setStrokeStyle(2, 0x0b1220, 0.25));
      container.add(this.add.rectangle(15, -13, 3, 30, color(bagItem.color)));
    }
    if (accessoryItem?.id === "casquette-wouri") {
      container.add(this.add.rectangle(0, -57, 39, 9, color(accessoryItem.color)));
      container.add(this.add.rectangle(12, -53, 25, 5, color(accessoryItem.color)));
    }
    if (accessoryItem?.id === "lunettes-horizon") {
      container.add(this.add.rectangle(-7, -37, 13, 8, color(accessoryItem.color)));
      container.add(this.add.rectangle(7, -37, 13, 8, color(accessoryItem.color)));
      container.add(this.add.rectangle(0, -37, 5, 2, color(accessoryItem.color)));
    }
    container.setScale(scale);
    return container;
  }

  private createCars() {
    const carData = [
      { x: 250, y: 690, speed: 95, direction: 1, color: 0xe76f51 },
      { x: 1500, y: 780, speed: 75, direction: -1, color: 0xa5d8ff },
      { x: 700, y: 1200, speed: 65, direction: 1, color: 0xf4d35e },
      { x: 2600, y: 700, speed: 110, direction: 1, color: 0x6c63ff },
      { x: 3900, y: 770, speed: 80, direction: -1, color: 0x80ed99 },
      { x: 1200, y: 1200, speed: 70, direction: -1, color: 0xe76f51 },
      { x: 4300, y: 680, speed: 100, direction: 1, color: 0xf4a261 },
    ];
    carData.forEach((data) => {
      const container = this.add.container(data.x, data.y, [
        this.add.rectangle(0, 0, 64, 30, data.color).setStrokeStyle(2, 0x0b1220, 0.25),
        this.add.rectangle(4, -8, 30, 16, 0x18263b),
        this.add.circle(-20, 16, 6, 0x18263b),
        this.add.circle(20, 16, 6, 0x18263b),
      ]).setDepth(40);
      if (data.direction < 0) container.setScale(-1, 1);
      this.cars.push({ container, speed: data.speed, direction: data.direction, y: data.y, hitCooldown: 0 });
    });
  }

  // Traffic lights at the crossing: east-west traffic stops on red (7 s per phase).
  private createTrafficLights() {
    [900, 1100].forEach((x) => {
      this.add.rectangle(x, 600, 6, 52, 0x18263b).setDepth(5);
      const light = this.add.circle(x, 572, 7, 0x80ed99).setStrokeStyle(2, 0x0b1220, 0.6).setDepth(6);
      this.lightPoles.push(light);
    });
  }

  private lightIsRed(time: number) {
    return Math.floor(time / 7000) % 2 === 1;
  }

  private createWaypoint() {
    this.waypoint = this.add.container(0, 0, [
      this.add.circle(0, 0, 28, 0xf4d35e, 0.18).setStrokeStyle(3, 0xf4d35e, 0.9),
      this.add.text(0, 0, "◆", { fontFamily: "Arial", fontSize: "22px", color: "#0b1220", fontStyle: "bold" }).setOrigin(0.5),
    ]).setDepth(35).setVisible(false);
  }

  private setupInput() {
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      ["W", "A", "S", "D", "Z", "Q"].forEach((key) => {
        this.keys[key] = this.input.keyboard!.addKey(key);
      });
    }
    this.input.on("pointerdown", this.handlePointerDown, this);
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer) {
    if (this.uiBlocked || this.riding) return;
    const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const hit = this.interactables.find((item) =>
      distance(worldPoint.x, worldPoint.y, item.x, item.y) < 58
      || distance(worldPoint.x, worldPoint.y, item.x, item.y - 74) < 36
    );
    if (hit) {
      this.goToInteraction(hit.id);
      return;
    }
    this.target = {
      x: Phaser.Math.Clamp(worldPoint.x, 25, WORLD.width - 25),
      y: Phaser.Math.Clamp(worldPoint.y, 25, WORLD.height - 25),
    };
    this.pendingInteraction = null;
  }

  private goToInteraction(id: string) {
    const item = this.interactables.find((interactable) => interactable.id === id);
    if (!item) return;
    if (distance(this.player.x, this.player.y, item.x, item.y) <= item.radius) {
      this.onInteraction(id);
      return;
    }
    this.target = { x: item.x, y: item.y };
    this.pendingInteraction = id;
  }

  public interactNearest() {
    if (this.uiBlocked || this.riding) return;
    const nearest = this.getNearest();
    if (nearest) this.onInteraction(nearest.id);
  }

  public setJoystick(x: number, y: number) {
    this.joystick = { x, y };
    if (Math.abs(x) + Math.abs(y) > 0.05) {
      this.target = null;
      this.pendingInteraction = null;
    }
  }

  public setUiBlocked(blocked: boolean) {
    this.uiBlocked = blocked;
    if (blocked) {
      this.target = null;
      this.pendingInteraction = null;
      this.joystick = { x: 0, y: 0 };
      this.moving = false;
    }
  }

  public getPosition() {
    return this.player ? { x: Math.round(this.player.x), y: Math.round(this.player.y) } : this.state.position;
  }

  public setWaypoint(id: string) {
    const location = LOCATIONS.find((item) => item.id === id);
    if (!location || !this.waypoint) return;
    this.waypoint.setPosition(location.x, location.y - 110).setVisible(true);
  }

  // Draws a simple two-wheeler under the player, or removes it when walking.
  private setVehicleVisual(vehicleId: string | null) {
    this.vehicleId = vehicleId;
    this.vehicleVisual?.destroy();
    this.vehicleVisual = undefined;
    const vehicle = vehicleId ? VEHICLE_BY_ID[vehicleId] : undefined;
    if (!vehicle || !this.player) return;
    const color = Phaser.Display.Color.HexStringToColor(vehicle.color).color;
    const wheels = [this.add.circle(-22, 14, 9, 0x0b1220), this.add.circle(22, 14, 9, 0x0b1220)];
    const body = this.add.rectangle(0, 8, 46, 8, color).setStrokeStyle(2, 0x0b1220, 0.5);
    this.vehicleVisual = this.add.container(this.player.x, this.player.y, [...wheels, body]).setDepth(this.player.depth - 1);
  }

  public moveTo(x: number, y: number) {
    if (!this.player) return;
    this.target = null;
    this.pendingInteraction = null;
    this.player.setPosition(x, y);
    this.cameras.main.centerOn(x, y);
  }

  public syncState(state: PlayerState) {
    this.state = state;
    if (!this.player) return;
    this.operational = isVehicleOperational(state);
    if (state.vehicle !== this.vehicleId) this.setVehicleVisual(state.vehicle);
    this.vehicleVisual?.setAlpha(this.operational ? 1 : 0.45);
    if (this.signature() !== this.playerSignature) {
      this.rebuildPlayerVisual();
      this.playerSignature = this.signature();
    }
    const aicha = this.markers.get("aicha");
    if (aicha) {
      aicha.text.setText(state.mission.status === "toDeliver" ? "?" : "!");
      aicha.background.setFillStyle(state.mission.status === "toDeliver" ? 0x80ed99 : 0xf4d35e);
    }
    const market = this.markers.get("marche");
    if (market) {
      market.container.setVisible(state.mission.status === "toPickup" || state.mission.status === "available");
      market.text.setText(state.mission.status === "toPickup" ? "!" : "i");
    }
    this.packageObject?.setVisible(state.mission.status === "toPickup");
    this.refreshNearby(true);
  }

  private handleResize(_size: Phaser.Structs.Size) {
    this.cameras.main.setZoom(this.scale.width < 800 ? 0.82 : 1);
  }

  private getNearest(): Interactable | null {
    if (!this.player) return null;
    let nearest: Interactable | null = null;
    let nearestDistance = Infinity;
    this.interactables.forEach((item) => {
      const currentDistance = distance(this.player.x, this.player.y, item.x, item.y);
      if (currentDistance <= item.radius && currentDistance < nearestDistance) {
        nearest = item;
        nearestDistance = currentDistance;
      }
    });
    return nearest;
  }

  private refreshNearby(force = false) {
    const nearest = this.getNearest();
    const info: NearbyInfo | null = nearest ? {
      id: nearest.id,
      name: nearest.name,
      action: nearest.id === "marche" && this.state.mission.status === "toPickup"
        ? "Prendre le colis"
        : nearest.id === "aicha" && this.state.mission.status === "toDeliver"
          ? "Livrer le colis"
          : nearest.action,
    } : null;
    const key = info ? `${info.id}:${info.action}` : "";
    if (force || key !== this.nearbyKey) {
      this.nearbyKey = key;
      this.onNearbyChange(info);
    }
  }

  private canMove(x: number, y: number) {
    if (x < 24 || y < 24 || x > WORLD.width - 24 || y > 1300) return false;
    return !this.obstacles.some((obstacle) => {
      const closestX = Phaser.Math.Clamp(x, obstacle.x, obstacle.x + obstacle.width);
      const closestY = Phaser.Math.Clamp(y, obstacle.y, obstacle.y + obstacle.height);
      return distance(x, y, closestX, closestY) < 19;
    });
  }

  public update(time: number, delta: number) {
    if (!this.player) return;
    this.updatePedestrians(delta);
    const red = this.lightIsRed(time);
    if (red !== this.lightRedNow) {
      this.lightRedNow = red;
      this.lightPoles.forEach((light) => light.setFillStyle(red ? 0xe76f51 : 0x80ed99));
    }
    this.cars.forEach((car) => {
      car.hitCooldown = Math.max(0, car.hitCooldown - delta / 1000);
      // Cars on the avenue queue before the crossing when the light is red.
      const queued = red && car.y < 900 && (
        (car.direction > 0 && car.container.x > 800 && car.container.x < 900)
        || (car.direction < 0 && car.container.x < 1200 && car.container.x > 1100)
      );
      if (queued) return;
      car.container.x += car.speed * car.direction * (delta / 1000);
      if (car.direction > 0 && car.container.x > WORLD.width + 80) car.container.x = -80;
      if (car.direction < 0 && car.container.x < -80) car.container.x = WORLD.width + 80;
    });
    this.markers.forEach((marker, id) => {
      const index = marker.container.getData("index") as number;
      marker.container.y = marker.baseY + Math.sin(time / 360 + index) * 4;
      if (id === "aicha" && this.state.mission.status === "toDeliver") marker.container.setScale(1.08);
      else marker.container.setScale(1);
    });
    this.waypoint?.setScale(1 + Math.sin(time / 250) * 0.08);
    if (this.vehicleVisual && this.player) this.vehicleVisual.setPosition(this.player.x, this.player.y);

    if (this.uiBlocked || this.riding) {
      this.moving = false;
      if (this.playerVisual) this.playerVisual.y = 0;
      return;
    }

    let dx = this.joystick.x;
    let dy = this.joystick.y;
    const keyboard = this.cursors;
    if (Math.abs(dx) + Math.abs(dy) < 0.05 && keyboard) {
      // Explicit checks keep AZERTY (ZQSD) and QWERTY (WASD) equally available.
      const right = Boolean(keyboard.right.isDown || this.keys.D?.isDown);
      const left = Boolean(keyboard.left.isDown || this.keys.A?.isDown || this.keys.Q?.isDown);
      const down = Boolean(keyboard.down.isDown || this.keys.S?.isDown);
      const up = Boolean(keyboard.up.isDown || this.keys.Z?.isDown || this.keys.W?.isDown);
      dx = Number(right) - Number(left);
      dy = Number(down) - Number(up);
    }

    if (Math.abs(dx) + Math.abs(dy) >= 0.05) {
      this.target = null;
      this.pendingInteraction = null;
    } else if (this.target) {
      const targetDistance = distance(this.player.x, this.player.y, this.target.x, this.target.y);
      if (targetDistance < 10) {
        this.target = null;
      } else {
        dx = (this.target.x - this.player.x) / targetDistance;
        dy = (this.target.y - this.player.y) / targetDistance;
      }
    }

    this.moving = Math.abs(dx) + Math.abs(dy) >= 0.05;
    if (this.moving) {
      const length = Math.hypot(dx, dy) || 1;
      dx /= length;
      dy /= length;
      // Vehicles accelerate gradually, are faster on roads, and stop working when broken down.
      const vehicle = this.operational && this.vehicleId ? VEHICLE_BY_ID[this.vehicleId] : null;
      const multiplier = vehicle ? vehicle.speedMultiplier : 1;
      const offRoadFactor = vehicle && !onRoad(this.player.x, this.player.y) ? 0.6 : 1;
      const maxSpeed = 245 * multiplier * offRoadFactor;
      this.velocity = Phaser.Math.Linear(this.velocity, maxSpeed, Math.min(1, (vehicle ? 2.2 : 12) * (delta / 1000)));
      const step = this.velocity * (delta / 1000);
      const nextX = this.player.x + dx * step;
      const nextY = this.player.y + dy * step;
      const startX = this.player.x;
      const startY = this.player.y;
      if (this.canMove(nextX, this.player.y)) this.player.x = nextX;
      if (this.canMove(this.player.x, nextY)) this.player.y = nextY;
      const travelled = distance(startX, startY, this.player.x, this.player.y);
      if (vehicle) {
        this.driven += travelled;
        if (this.driven >= DRIVE_TICK) {
          this.onDrive(this.driven);
          this.driven = 0;
        }
      } else {
        this.walked += travelled;
        this.stepDistance += travelled;
        if (this.stepDistance >= 70) {
          this.stepDistance = 0;
          sfx.step();
        }
        if (this.walked >= ENCOUNTER_EVERY) {
          this.walked = 0;
          if (Math.random() < ENCOUNTER_CHANCE) {
            this.spawnAttacker();
            this.onEncounter();
          }
        }
      }
      if (dx < -0.1) this.facingLeft = true;
      if (dx > 0.1) this.facingLeft = false;
      if (this.playerVisual) {
        this.playerVisual.y = Math.sin(time / 75) * 2;
        this.playerVisual.setScale(this.facingLeft ? -1.08 : 1.08, 1.08);
      }
    } else {
      this.velocity = 0;
      if (this.playerVisual) {
        this.playerVisual.y = 0;
        this.playerVisual.setScale(this.facingLeft ? -1.08 : 1.08, 1.08);
      }
    }

    this.checkCollisions(delta);
    this.refreshNearby();
    if (this.pendingInteraction) {
      const item = this.interactables.find((interactable) => interactable.id === this.pendingInteraction);
      if (item && distance(this.player.x, this.player.y, item.x, item.y) <= item.radius) {
        const id = item.id;
        this.pendingInteraction = null;
        this.target = null;
        this.onInteraction(id);
      }
    }
  }

  // Pedestrians patrol their sidewalk; a vehicle that hits one makes them tumble, without harm.
  private updatePedestrians(delta: number) {
    this.pedestrians.forEach((walker) => {
      walker.cooldown = Math.max(0, walker.cooldown - delta / 1000);
      if (walker.down) return;
      walker.container.x += walker.speed * walker.direction * (delta / 1000);
      if (walker.container.x > walker.baseX + walker.range) walker.direction = -1;
      if (walker.container.x < walker.baseX - walker.range) walker.direction = 1;
      walker.container.setScale(walker.direction < 0 ? -1 : 1, 1);
      walker.container.setDepth(walker.baseY);
    });
  }

  // Simple box checks between the player (on foot or in a vehicle), cars and pedestrians.
  private checkCollisions(delta: number) {
    this.crashCooldown = Math.max(0, this.crashCooldown - delta / 1000);
    if (this.riding || !this.player) return;
    const vehicle = this.operational && this.vehicleId !== null;
    const halfW = vehicle ? 30 : 14;
    const halfH = vehicle ? 16 : 12;
    const px = this.player.x;
    const py = this.player.y;
    const bounce = (fromX: number, distance: number) => {
      const direction = px >= fromX ? 1 : -1;
      const nx = px + direction * distance;
      if (this.canMove(nx, py)) this.player.x = nx;
      this.velocity = 0;
    };

    for (const car of this.cars) {
      const overlapX = Math.abs(car.container.x - px) < 32 + halfW;
      const overlapY = Math.abs(car.y - py) < 15 + halfH;
      if (overlapX && overlapY && car.hitCooldown <= 0 && this.crashCooldown <= 0) {
        car.hitCooldown = 1.2;
        this.crashCooldown = 0.8;
        bounce(car.container.x, vehicle ? 70 : 50);
        sfx.crash();
        this.onCrash(vehicle ? "car" : "walker");
        this.cameras.main.shake(180, 0.004);
        return;
      }
    }

    for (const walker of this.pedestrians) {
      if (walker.down || walker.cooldown > 0) continue;
      const overlapX = Math.abs(walker.container.x - px) < 26 + halfW;
      const overlapY = Math.abs(walker.baseY - py) < 20 + halfH;
      if (vehicle && overlapX && overlapY) {
        walker.cooldown = 4;
        walker.down = true;
        sfx.stumble();
        this.onCrash("pedestrian");
        this.tweens.add({ targets: walker.container, angle: 90, y: walker.baseY + 10, duration: 220, yoyo: false });
        this.time.delayedCall(1800, () => {
          this.tweens.add({ targets: walker.container, angle: 0, y: walker.baseY, duration: 300 });
          walker.down = false;
        });
        return;
      }
    }
  }

  // Bus ride: the bus drives along the avenue, the player is inside, the camera follows the bus.
  public playBus(stopIds: string[], onDone: () => void) {
    const stops = stopIds.map((id) => BUS_STOP_BY_ID[id]).filter(Boolean);
    if (stops.length < 2) {
      onDone();
      return;
    }
    const path = stops.map((stop) => ({ x: stop.x, y: stop.id === "stop-akwa" ? stop.y : BUS_PATH_Y }));
    this.riding = true;
    this.target = null;
    this.velocity = 0;
    this.joystick = { x: 0, y: 0 };
    this.player.setVisible(false);
    this.vehicleVisual?.setVisible(false);
    const bus = this.add.container(path[0].x, path[0].y - 30, [
      this.add.rectangle(0, 0, 150, 56, 0xf4d35e).setStrokeStyle(3, 0x0b1220, 0.5),
      this.add.rectangle(0, -8, 132, 22, 0x18263b),
      this.add.rectangle(0, -8, 128, 18, 0xa5d8ff, 0.4),
      this.add.text(0, 14, "BUS · DOUALA", { fontFamily: "Arial", fontSize: "12px", color: "#0b1220", fontStyle: "bold" }).setOrigin(0.5),
      this.add.circle(-44, 28, 11, 0x18263b),
      this.add.circle(44, 28, 11, 0x18263b),
    ]).setDepth(70);
    // Passengers sway with the ride.
    const passengerColors = [0x7a4a32, 0x5b3526, 0x8c5a3c, 0x7a4a32];
    passengerColors.forEach((color, i) => {
      const head = this.add.circle(-48 + i * 32, -12, 7, color).setStrokeStyle(1, 0x0b1220, 0.5);
      bus.add(head);
      this.tweens.add({ targets: head, y: -10, duration: 380 + i * 60, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    });
    this.cameras.main.startFollow(bus, true, 0.15, 0.15);
    const engine = this.time.addEvent({ delay: 420, loop: true, callback: () => sfx.whoosh() });

    const drive = (index: number) => {
      if (index >= path.length - 1) {
        engine.remove(false);
        bus.destroy();
        this.riding = false;
        this.player.setVisible(true);
        this.vehicleVisual?.setVisible(true);
        this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
        onDone();
        return;
      }
      const from = path[index];
      const to = path[index + 1];
      const duration = Math.max(600, Math.hypot(to.x - from.x, to.y - from.y) / 0.42);
      this.tweens.add({
        targets: bus,
        x: to.x,
        y: to.y - 30,
        duration,
        ease: "Sine.easeInOut",
        onComplete: () => this.time.delayedCall(index + 1 < path.length - 1 ? 900 : 300, () => drive(index + 1)),
      });
    };
    drive(0);
  }

  // Attacker appears beside the player at the start of a street encounter.
  private spawnAttacker() {
    this.endEncounter();
    const side = this.facingLeft ? -1 : 1;
    const container = this.createAvatar({ skin: "#5b3526", hair: "#151515", outfit: "#2b2d42", secondary: "#171717" }, [], 1.05);
    container.setPosition(this.player.x + side * 120, this.player.y);
    container.setDepth(this.player.y + 1);
    container.setAlpha(0);
    this.tweens.add({ targets: container, alpha: 1, duration: 250 });
    this.attacker = container;
  }

  public endEncounter() {
    if (!this.attacker) return;
    const old = this.attacker;
    this.attacker = undefined;
    this.tweens.add({ targets: old, alpha: 0, duration: 350, onComplete: () => old.destroy() });
  }

  // Non-lethal combat and talk: every choice has a short animation and sound.
  public playEncounter(choice: EncounterChoice, outcome: EncounterOutcome, weapon: "fist" | "baton" | "pistolet", onDone: () => void) {
    const attacker = this.attacker;
    if (!attacker || !this.player) {
      onDone();
      return;
    }
    // "riding" doubles as a busy flag: input and collisions pause during the animation.
    this.riding = true;
    const side = attacker.x >= this.player.x ? 1 : -1;
    const finish = () => {
      this.riding = false;
      onDone();
    };
    const awayX = attacker.x + side * 320;

    if (choice === "pay") {
      sfx.coin();
      this.sequence([
          { targets: attacker, x: this.player.x + side * 40, duration: 300 },
          { targets: attacker, x: awayX, duration: 700, ease: "Sine.easeIn", onComplete: () => this.endEncounter() },
        ], finish);
      return;
    }

    if (choice === "talk") {
      this.sequence([
          { targets: attacker, x: attacker.x + 8, duration: 120, yoyo: true, repeat: 4 },
          outcome === "success"
            ? { targets: attacker, x: awayX, duration: 900, ease: "Sine.easeIn", onComplete: () => this.endEncounter() }
            : { targets: attacker, x: attacker.x + side * 30, duration: 400 },
        ], finish);
      return;
    }

    if (choice === "weapon") {
      // The player lunges with the weapon; the swing sound depends on the weapon.
      const swing = weapon === "pistolet" ? sfx.zap : weapon === "baton" ? sfx.whoosh : sfx.whoosh;
      swing();
      const prop = weapon === "pistolet"
        ? this.add.rectangle(this.player.x + side * 26, this.player.y - 8, 26, 9, 0x2b2d42).setDepth(this.player.depth + 1)
        : weapon === "baton"
          ? this.add.rectangle(this.player.x + side * 24, this.player.y - 14, 6, 48, 0x8d5524).setDepth(this.player.depth + 1)
          : null;
      const timeline = [
        { targets: this.player, x: this.player.x + side * 40, duration: 150, ease: "Quad.easeOut", onStart: () => { if (prop) this.tweens.add({ targets: prop, angle: side * 70, duration: 150 }); } },
      ];
      if (outcome === "success") {
        timeline.push(
          { targets: attacker, x: attacker.x + side * 6, duration: 60, onStart: () => { attacker.setAlpha(0.5); (sfx.hit)(); this.cameras.main.shake(160, 0.006); } } as never,
          { targets: attacker, angle: side * 90, y: attacker.y + 14, duration: 350, ease: "Bounce.easeOut", onStart: () => attacker.setAlpha(1) } as never,
        );
        this.time.delayedCall(700, () => this.showStars(attacker));
        this.time.delayedCall(2000, () => {
          this.tweens.add({ targets: attacker, angle: 0, y: attacker.y - 14, duration: 280 });
        });
        timeline.push({ targets: attacker, x: awayX, duration: 800, ease: "Sine.easeIn", onComplete: () => this.endEncounter() } as never);
      } else {
        timeline.push(
          { targets: attacker, x: attacker.x - side * 70, duration: 160, ease: "Quad.easeOut" } as never,
          { targets: this.player, x: this.player.x - side * 60, duration: 220, onStart: () => { sfx.stumble(); this.cameras.main.shake(120, 0.003); } } as never,
          { targets: attacker, x: awayX, duration: 800, ease: "Sine.easeIn", onStart: () => sfx.whoosh(), onComplete: () => this.endEncounter() } as never,
        );
      }
      this.sequence(timeline, () => {
        prop?.destroy();
        if (outcome === "success") sfx.success();
        finish();
      });
      return;
    }

    // flee: the player runs away, the attacker follows and gives up or catches up.
    this.sequence([
        { targets: this.player, x: this.player.x - side * 240, duration: 700, ease: "Quad.easeIn" },
        outcome === "success"
          ? { targets: attacker, x: attacker.x - side * 160, duration: 500, onComplete: () => this.endEncounter() }
          : { targets: attacker, x: this.player.x - side * 30, duration: 500, onStart: () => sfx.stumble() },
    ], finish);
  }

  // Runs tweens one after another; each step can have onStart and onComplete callbacks.
  private sequence(steps: Step[], onDone: () => void) {
    const run = (index: number) => {
      if (index >= steps.length) {
        onDone();
        return;
      }
      const { onComplete, ...config } = steps[index];
      this.tweens.add({
        ...config,
        onComplete: () => {
          onComplete?.();
          run(index + 1);
        },
      } as Phaser.Types.Tweens.TweenBuilderConfig);
    };
    run(0);
  }

  private showStars(target: Phaser.GameObjects.Container) {
    const stars = this.add.text(target.x, target.y - 70, "★ ★ ★", { fontFamily: "Arial", fontSize: "22px", color: "#f4d35e", fontStyle: "bold" }).setOrigin(0.5).setDepth(120);
    this.tweens.add({ targets: stars, angle: 360, duration: 1200, repeat: 1, onComplete: () => stars.destroy() });
  }
}

