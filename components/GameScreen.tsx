"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import {
  ArrowRight, Briefcase, Check, Clock, Fuel, Gauge, Globe2, Home, Map, MapPin, Navigation,
  Pause, Package, Play, Save, Shield, Shirt, ShoppingBag, Sparkles, Swords, Users, Volume2, VolumeX, Wallet, Wrench, X, Zap,
} from "lucide-react";
import GameCanvas, { type GameCanvasHandle } from "./GameCanvas";
import CharacterPortrait from "./CharacterPortrait";
import CareerModal from "./CareerModal";
import SocialModal from "./SocialModal";
import { CATALOG, CHARACTER_BY_ID, ITEM_BY_ID, JOB_BY_ID, LOCATIONS, MISSION_BY_ID } from "@/game/data";
import { getJobSalary } from "@/game/career";
import { BUS, BUS_STOPS, BUS_STOP_BY_ID, DISTRICT_SCENES, ENCOUNTER_SCRIPTS, MAX_ACTIVE_MISSIONS, MAX_SKILL_LEVEL, MISSIONS, VEHICLES, FUEL_PRICE, REPAIR_PRICE } from "@/game/data";
import { evaluateMissions, featuredMission, missionProgress, requirementsMet, startMission, withCounter } from "@/game/missions";
import { sfx, setMuted, speak, startAmbient } from "@/game/sfx";
import {
  acceptMission, completeMission, equipItem, formatCredits, formatTime,
  levelFromXp, pickupPackage, purchaseItem, restAtHome,
  buyVehicle, equipVehicle, takeBus, busFare, driveDistance, isVehicleOperational,
  refuelVehicle, repairVehicle, availableSkillPoints, spendSkillPoint, resolveEncounter,
  vehicleCondition, encounterWeaponBonus, applyDistrictOption, applyCrash,
} from "@/game/logic";
import { clearGame, saveGame } from "@/game/save";
import { getSyncId } from "@/game/cloud";
import type { ActionResult, CrashKind, DriveStat, EncounterChoice, EncounterScript, NearbyInfo, PlayerState, SocialPersonId } from "@/game/types";

type ModalType = "inventory" | "shop" | "map" | "pause" | "mission" | "rest" | "airport" | "career" | "social" | "transport" | "upkeep" | "skills" | "encounter" | "district" | "missions" | "dialogue" | null;
type UpkeepMode = "fuel" | "repair";


type MissionContext = "aicha" | "marche";

interface GameScreenProps {
  initialState: PlayerState;
  onExit: () => void;
  onReset: () => void;
}

interface Dialogue {
  eyebrow: string;
  title: string;
  text: string;
}

export default function GameScreen({ initialState, onExit, onReset }: GameScreenProps) {
  const [player, setPlayer] = useState<PlayerState>(() => evaluateMissions(initialState).state);
  const playerRef = useRef<PlayerState>(player);
  const gameRef = useRef<GameCanvasHandle>(null);
  const toastTimer = useRef<number | null>(null);
  const [nearby, setNearby] = useState<NearbyInfo | null>(null);
  const [modal, setModal] = useState<ModalType>(null);
  const [missionContext, setMissionContext] = useState<MissionContext>("aicha");
  const [socialPerson, setSocialPerson] = useState<SocialPersonId>("kevin");
  const [socialRestaurant, setSocialRestaurant] = useState(false);
  const [dialogue, setDialogue] = useState<Dialogue | null>(null);
  const [transportStop, setTransportStop] = useState<string>(BUS_STOPS[1].id);
  const [upkeepMode, setUpkeepMode] = useState<UpkeepMode>("fuel");
  const [encounterScript, setEncounterScript] = useState<EncounterScript | null>(null);
  const [districtId, setDistrictId] = useState<string | null>(null);
  const [districtReply, setDistrictReply] = useState<string | null>(null);
  const [speech, setSpeech] = useState<{ speaker: string; text: string } | null>(null);
  const speechTimer = useRef<number | null>(null);
  const [muted, setMutedState] = useState(false);
  const [toast, setToast] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [syncCode, setSyncCode] = useState<string | null>(null);
  useEffect(() => { setSyncCode(getSyncId()); }, []);

  const character = CHARACTER_BY_ID[player.characterId];
  const level = levelFromXp(player.xp);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3600);
  };

  const refreshPosition = () => {
    const position = gameRef.current?.getPosition();
    if (!position) return;
    const next = { ...playerRef.current, position };
    playerRef.current = next;
    setPlayer(next);
  };

  // Saves the state and updates missions; returns a line about missions completed by this change.
  const persist = (next: PlayerState): string => {
    const position = gameRef.current?.getPosition() ?? next.position;
    const evaluated = evaluateMissions({ ...next, position });
    const saved = { ...evaluated.state, position };
    playerRef.current = saved;
    setPlayer(saved);
    saveGame(saved);
    return evaluated.completed.map((mission) => `Mission réussie : ${mission.title} (+${formatCredits(mission.reward.credits)})`).join(" · ");
  };

  const applyResult = (result: ActionResult, closeModal = false) => {
    const extra = result.ok ? persist(result.state) : "";
    showToast(extra ? `${result.message} · ${extra}` : result.message);
    if (closeModal) setModal(null);
    return result.ok;
  };

  const openDialogue = (next: Dialogue) => {
    setDialogue(next);
    setModal("dialogue");
    speak(next.text);
  };

  const showSpeech = (speaker: string, text: string) => {
    setSpeech({ speaker, text });
    if (speechTimer.current) window.clearTimeout(speechTimer.current);
    speechTimer.current = window.setTimeout(() => setSpeech(null), 4500);
  };

  const toggleSound = () => {
    const next = !muted;
    setMutedState(next);
    setMuted(next);
  };

  const openModal = (next: ModalType) => {
    if (next === "map" || next === "pause") refreshPosition();
    setConfirmReset(false);
    setModal(next);
  };

  const openMission = (context: MissionContext) => {
    setMissionContext(context);
    setModal("mission");
  };

  const openSocial = (person: SocialPersonId, restaurant = false) => {
    setSocialPerson(person);
    setSocialRestaurant(restaurant);
    setModal("social");
  };

  const openUpkeep = (mode: UpkeepMode) => {
    setUpkeepMode(mode);
    setModal("upkeep");
  };

  const openDistrict = (id: string) => {
    const scene = DISTRICT_SCENES[id];
    if (!scene) return;
    setDistrictId(id);
    setDistrictReply(null);
    setDialogue({ eyebrow: scene.eyebrow, title: scene.title, text: scene.intro });
    setModal("district");
    speak(scene.intro);
  };

  const openTransport = (stopId: string) => {
    setTransportStop(stopId);
    setModal("transport");
  };

  const handleInteraction = (id: string) => {
    const current = playerRef.current;
    if (id.startsWith("stop-")) {
      openTransport(id);
      return;
    }
    switch (id) {
      case "aicha":
        if (current.mission.status === "toPickup") {
          openDialogue({
            eyebrow: "STUDIO NOMAD · AÏCHA",
            title: "Le colis t’attend au marché.",
            text: "Direction le Marché Central, dans le quartier d’Akwa. Le marqueur jaune t’indiquera le chemin.",
          });
        } else {
          openMission("aicha");
        }
        break;
      case "boutique":
        openModal("shop");
        break;
      case "marche":
        if (current.mission.status === "toPickup") openMission("marche");
        else if (current.mission.status === "toDeliver") {
          openDialogue({
            eyebrow: "MARCHÉ CENTRAL",
            title: "Tu as déjà ton colis.",
            text: "Ramène-le à Aïcha au Studio Nomad pour toucher ta récompense.",
          });
        } else {
          openDialogue({
            eyebrow: "MARCHÉ CENTRAL · AKWA",
            title: "La ville bout d’activité.",
            text: "Les étals vendent du piment et des agrumes. Reviens voir Aïcha pour accepter ta première livraison remunerée.",
          });
        }
        break;
      case "maison":
        openModal("rest");
        break;
      case "kevin":
        openSocial("kevin");
        break;
      case "emploi":
        openModal("career");
        break;
      case "restaurant":
        openSocial("kevin", true);
        break;
      case "aeroport":
        openModal("airport");
        break;
      case "station":
        openUpkeep("fuel");
        break;
      case "garage":
        openUpkeep("repair");
        break;
      case "skills":
        openModal("skills");
        break;
      case "bonamoussadi":
      case "deido":
        openDistrict(id);
        break;
      default:
        break;
    }
  };

  // Ambience starts on the first click or key press (browsers block audio before that).
  useEffect(() => {
    const start = () => startAmbient();
    window.addEventListener("pointerdown", start, { once: true });
    window.addEventListener("keydown", start, { once: true });
    return () => {
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
    };
  }, []);

  useEffect(() => {
    gameRef.current?.setUiBlocked(modal !== null);
  }, [modal]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (modal) closeModal();
        else openModal("pause");
        return;
      }
      if (modal) return;
      const key = event.key.toLowerCase();
      if (key === "e") {
        event.preventDefault();
        gameRef.current?.interact();
      } else if (key === "i") {
        event.preventDefault();
        openModal("inventory");
      } else if (key === "j") {
        event.preventDefault();
        openModal("missions");
      } else if (key === "c") {
        event.preventDefault();
        openModal("skills");
      } else if (key === "m") {
        event.preventDefault();
        openModal("map");
      }
      // Arrow keys are intentionally left untouched so Phaser can capture them.
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modal]);

  useEffect(() => {
    const savePosition = () => {
      const position = gameRef.current?.getPosition();
      if (!position) return;
      const current = { ...playerRef.current, position };
      const moved = playerRef.current.position.x !== position.x || playerRef.current.position.y !== position.y;
      playerRef.current = current;
      if (moved) setPlayer(current);
      saveGame(current);
    };
    const interval = window.setInterval(savePosition, 5000);
    window.addEventListener("pagehide", savePosition);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("pagehide", savePosition);
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const nearestLocation = useMemo(() => {
    return LOCATIONS.reduce((closest, location) => {
      const currentDistance = Math.hypot(player.position.x - location.x, player.position.y - location.y);
      const closestDistance = Math.hypot(player.position.x - closest.x, player.position.y - closest.y);
      return currentDistance < closestDistance ? location : closest;
    }, LOCATIONS[0]);
  }, [player.position]);

  const missionCopy = () => {
    switch (player.mission.status) {
      case "toPickup": return { label: "MISSION EN COURS", title: "Récupère le colis", text: "Direction le Marché Central, quartier d’Akwa.", progress: 35 };
      case "toDeliver": return { label: "COLIS EN MAIN", title: "Ramène-le à Aïcha", text: "Le Studio Nomad t’attend à Bonanjo.", progress: 75 };
      case "completed": return { label: "MISSION TERMINÉE", title: "Premiers pas à Douala", text: `${player.mission.completedCount} livraison(s) réussie(s). Tu peux en reprendre une.`, progress: 100 };
      default: return { label: "PREMIÈRE MISSION", title: "Livraison express", text: "Parle à Aïcha devant le Studio Nomad.", progress: 0 };
    }
  };
  const featured = featuredMission(player);
  const KIND_LABEL = { story: "CHAPITRE 1", daily: "QUOTIDIENNE", career: "CARRIÈRE", social: "SOCIALE" } as const;
  const mission = featured
    ? { label: KIND_LABEL[featured.mission.kind], title: featured.mission.title, text: featured.mission.description, progress: Math.round((featured.progress / featured.mission.goal.target) * 100) }
    : missionCopy();
  const currentJob = player.career.jobId ? JOB_BY_ID[player.career.jobId] : null;
  const careerSalary = getJobSalary(player);

  const handleShopItem = (itemId: string) => {
    const current = playerRef.current;
    const result = current.inventory.includes(itemId) ? equipItem(current, itemId) : purchaseItem(current, itemId);
    applyResult(result);
  };

  const handleAcceptMission = () => applyResult(acceptMission(playerRef.current), true);
  const handlePickup = () => applyResult(pickupPackage(playerRef.current), true);
  const handleCompleteMission = () => {
    // The delivery waits for the talk with Aïcha (step s1 requirement).
    const current = playerRef.current;
    if (!requirementsMet(current, MISSION_BY_ID.s1, current.missions.s1)) {
      showToast("Parle d’abord à Aïcha avant de livrer le colis.");
      return;
    }
    applyResult(withCounter(completeMission(current), "delivery"), true);
  };
  const handleStartMission = (missionId: string) => applyResult(startMission(playerRef.current, missionId));
  const handleRest = () => applyResult(restAtHome(playerRef.current), true);

  const handleBus = (destinationId: string) => {
    const from = transportStop;
    const result = withCounter(takeBus(playerRef.current, from, destinationId), "bus");
    if (!result.ok) {
      applyResult(result, true);
      return;
    }
    const line = BUS_STOPS.map((stop) => stop.id);
    const i = line.indexOf(from);
    const j = line.indexOf(destinationId);
    const route = i < j ? line.slice(i, j + 1) : line.slice(j, i + 1).reverse();
    // The fare is charged now; the ride plays out in the scene, then the player steps off.
    playerRef.current = result.state;
    setPlayer(result.state);
    showToast(result.message);
    setModal(null);
    gameRef.current?.playBus(route, () => {
      gameRef.current?.moveTo(result.state.position.x, result.state.position.y);
      const extra = persist(result.state);
      if (extra) showToast(extra);
    });
  };

  const handleCrash = (kind: CrashKind) => {
    const result = applyCrash(playerRef.current, kind);
    persist(result.state);
    showToast(result.message);
  };

  const handleDistrictOption = (optionId: string) => {
    if (!districtId) return;
    const option = DISTRICT_SCENES[districtId]?.options.find((item) => item.id === optionId);
    const result = withCounter(applyDistrictOption(playerRef.current, districtId, optionId), `district:${districtId}`, `district:${districtId}:${optionId}`);
    if (!result.ok || !option) {
      showToast(result.message);
      return;
    }
    sfx[option.sound]();
    persist(result.state);
    setDistrictReply(result.message);
    speak(result.message);
  };

  // Driving: the scene reports distance; fuel and wear follow it.
  const handleDrive = (pixels: number) => {
    const current = playerRef.current;
    const next = driveDistance(current, pixels);
    if (isVehicleOperational(current) && !isVehicleOperational(next)) {
      showToast("Ton véhicule est en panne. Fais le plein à la station ou va à la révision.");
    }
    persist(next);
  };

  const handleEncounter = () => {
    const script = ENCOUNTER_SCRIPTS[Math.floor(Math.random() * ENCOUNTER_SCRIPTS.length)];
    setEncounterScript(script);
    setDialogue({ eyebrow: "RENCONTRE DANS LA RUE", title: script.title, text: script.text });
    setModal("encounter");
    speak(script.text, 0.85);
  };

  const handleEncounterChoice = (choice: EncounterChoice) => {
    const script = encounterScript;
    if (!script) return;
    const current = playerRef.current;
    const weapon = current.equipped.includes("pistolet-impulsion") ? "pistolet" : current.equipped.includes("baton-marche") ? "baton" : "fist";
    const roll = Math.floor(Math.random() * 100);
    const result = resolveEncounter(current, choice, roll);
    setEncounterScript(null);
    persist(result.state);
    showToast(result.message);
    const line = result.outcome ? script.replies[choice][result.outcome] : "";
    if (line) {
      showSpeech(script.attacker, line);
      speak(line, 0.85);
    }
    setModal(null);
    gameRef.current?.playEncounter(choice, result.outcome ?? "neutral", weapon, () => gameRef.current?.endEncounter());
  };

  // Closing the encounter window without a choice makes the attacker leave.
  const closeModal = () => {
    if (modal === "encounter") {
      setEncounterScript(null);
      gameRef.current?.endEncounter();
    }
    setModal(null);
  };

  const handleUpkeep = (vehicleId: string, mode: UpkeepMode) => {
    const current = playerRef.current;
    applyResult(mode === "fuel" ? refuelVehicle(current, vehicleId) : repairVehicle(current, vehicleId));
  };

  const handleSkill = (stat: DriveStat) => applyResult(spendSkillPoint(playerRef.current, stat));

  const handleVehicle = (vehicleId: string) => {
    const current = playerRef.current;
    const result = current.vehicles.includes(vehicleId) ? equipVehicle(current, vehicleId) : buyVehicle(current, vehicleId);
    applyResult(result);
  };

  const saveNow = () => {
    refreshPosition();
    persist(playerRef.current);
    showToast("Progression sauvegardée sur cet appareil.");
  };

  const returnHome = () => {
    refreshPosition();
    saveGame(playerRef.current);
    onExit();
  };

  const resetGame = () => {
    clearGame();
    onReset();
  };

  const setWaypoint = (id: string) => {
    const location = LOCATIONS.find((item) => item.id === id);
    gameRef.current?.setWaypoint(id);
    if (location) showToast(`Repère ajouté : ${location.name}.`);
    setModal(null);
  };

  return (
    <main className="game-screen">
      <GameCanvas
        ref={gameRef}
        initialState={initialState}
        state={player}
        onInteraction={handleInteraction}
        onNearbyChange={setNearby}
        onDrive={handleDrive}
        onEncounter={handleEncounter}
        onCrash={handleCrash}
      />

      <div className="game-hud">
        <header className="hud-top">
          <div className="hud-brand">
            <span className="brand-mark"><Globe2 size={19} /></span>
            <div><strong>WORLD<span>LIFE</span></strong><small>PROTOTYPE 0.2</small></div>
          </div>
          <div className="hud-location">
            <MapPin size={16} />
            <div><strong>Douala</strong><small>{nearestLocation.district} · Jour {player.day} · {formatTime(player.minutes)}</small></div>
          </div>
          <div className="hud-stats">
            <div className="hud-stat hud-wallet"><Wallet size={17} /><div><small>CRÉDITS</small><strong>{formatCredits(player.credits)}</strong></div></div>
            <div className="hud-stat"><Zap size={17} /><div><small>ÉNERGIE</small><div className="mini-meter"><span style={{ width: `${player.energy}%` }} /></div></div></div>
            <div className="hud-stat hud-mood"><Sparkles size={17} /><div><small>MORAL</small><strong>{player.mood}%</strong></div></div>
            <div className="hud-stat hud-reputation"><Briefcase size={17} /><div><small>RÉPUTATION</small><strong>{player.reputation}%</strong></div></div>
          </div>
          <div className="hud-buttons">
            <button onClick={() => openModal("career")} title="Carrière et formations" aria-label="Ouvrir la carrière"><Briefcase size={19} /></button>
            <button onClick={() => openSocial("kevin")} title="Vie sociale" aria-label="Ouvrir la vie sociale"><Users size={19} /></button>
            <button onClick={() => openModal("skills")} title="Compétences (C)" aria-label="Ouvrir les compétences"><Gauge size={19} />{availableSkillPoints(player) > 0 && <span>{availableSkillPoints(player)}</span>}</button>
            <button onClick={() => openModal("inventory")} title="Inventaire (I)" aria-label="Ouvrir l’inventaire"><ShoppingBag size={19} /><span>I</span></button>
            <button onClick={() => openModal("map")} title="Carte (M)" aria-label="Ouvrir la carte"><Map size={19} /><span>M</span></button>
            <button onClick={toggleSound} title={muted ? "Activer le son" : "Couper le son"} aria-label={muted ? "Activer le son" : "Couper le son"}>{muted ? <VolumeX size={19} /> : <Volume2 size={19} />}</button>
            <button onClick={() => openModal("pause")} title="Pause (Échap)" aria-label="Ouvrir le menu pause"><Pause size={19} /></button>
          </div>
        </header>

        <aside className="mission-card">
          <div className="mission-card-top"><span><Sparkles size={14} /> {mission.label}</span><b>{player.mission.completedCount}</b></div>
          <h3>{mission.title}</h3>
          <p>{mission.text}</p>
          <div className="mission-progress"><span style={{ width: `${mission.progress}%` }} /></div>
          <button onClick={() => openModal("missions")}>Voir les missions <ArrowRight size={15} /></button>
        </aside>

        <aside className="career-card">
          <div className="career-card-top"><span><Briefcase size={14} /> CARRIÈRE</span><b>{currentJob ? `RANG ${player.career.rank}` : "—"}</b></div>
          <h3>{currentJob ? currentJob.name : "Trouve ton premier poste"}</h3>
          <p>{currentJob ? `${formatCredits(careerSalary)} / journée · ${player.career.shifts} journée(s)` : "Agence Emploi · Bonanjo"}</p>
          <button onClick={() => openModal("career")}>{currentJob ? "Gérer ma carrière" : "Voir les offres"} <ArrowRight size={15} /></button>
        </aside>

        <div className="hud-level"><span>NIVEAU {level}</span><div><i style={{ width: `${player.xp % 100}%` }} /></div><small>{player.xp % 100}/100 XP</small></div>
        <div className="desktop-controls"><span><kbd>ZQSD</kbd> / flèches pour marcher</span><span><kbd>E</kbd> interagir</span><span><kbd>I</kbd> inventaire</span><span><kbd>C</kbd> compétences</span><span><kbd>J</kbd> missions</span><span><kbd>M</kbd> carte</span></div>

        {nearby && !modal && (
          <div className="interaction-prompt">
            <span className="interaction-key">E</span>
            <div><small>{nearby.name}</small><strong>{nearby.action}</strong></div>
            <button onClick={() => gameRef.current?.interact()}>Interagir <ArrowRight size={15} /></button>
          </div>
        )}

        <MobileControls
          onMove={(x, y) => gameRef.current?.setJoystick(x, y)}
          onAction={() => gameRef.current?.interact()}
          nearby={nearby}
        />

        {modal && (
          <ModalShell
            title={getModalTitle(modal, dialogue, socialRestaurant)}
            eyebrow={getModalEyebrow(modal, dialogue, missionContext, socialRestaurant, player.inventory.length)}
            onClose={closeModal}
          >
            {modal === "transport" && (() => {
              const origin = BUS_STOP_BY_ID[transportStop];
              const atStop = origin && Math.hypot(player.position.x - origin.x, player.position.y - origin.y) <= 160;
              return (
              <>
                <div className="modal-balance"><Wallet size={17} /><span>Ton portefeuille</span><strong>{formatCredits(player.credits)}</strong></div>
                <h3 className="transport-heading">Bus · {origin?.name}</h3>
                <p className="modal-intro">
                  {atStop ? "Tu es à l’arrêt. " : "Tu dois être à l’arrêt pour monter. "}
                  Le bus coûte {formatCredits(BUS.baseFare)} pour le premier arrêt, puis {formatCredits(BUS.extraStopFare)} par arrêt supplémentaire. Compte {BUS.minutesPerStop} minutes par arrêt.
                </p>
                <div className="transport-list">
                  {BUS_STOPS.filter((stop) => stop.id !== transportStop).map((stop) => {
                    const trip = busFare(transportStop, stop.id);
                    return (
                      <button key={stop.id} className="transport-row" onClick={() => handleBus(stop.id)} disabled={!atStop || player.credits < trip.fare}>
                        <span>{stop.name}</span>
                        <small>{formatCredits(trip.fare)} · {trip.minutes} min · {trip.stops} arrêt(s)</small>
                      </button>
                    );
                  })}
                </div>
                <h3 className="transport-heading">Véhicules</h3>
                <p className="modal-intro">Un véhicule acheté rejoint ton garage. Clique sur un véhicule possédé pour le garer ou le reprendre. Il faut de l’essence et de l’entretien pour rouler.</p>
                <div className="transport-list">
                  {VEHICLES.map((vehicle) => {
                    const owned = player.vehicles.includes(vehicle.id);
                    const active = player.vehicle === vehicle.id;
                    const condition = vehicleCondition(player, vehicle.id);
                    return (
                      <button key={vehicle.id} className={`transport-row ${active ? "owned" : ""}`} onClick={() => handleVehicle(vehicle.id)}>
                        <span>{vehicle.name} · {vehicle.description}</span>
                        <small>{active ? "Équipé" : owned ? `Reprendre · état ${Math.round(condition.condition)}%` : `Acheter · ${formatCredits(vehicle.price)}`}</small>
                      </button>
                    );
                  })}
                </div>
                {player.vehicle && (
                  <button className="shop-social-button" onClick={() => applyResult(equipVehicle(playerRef.current, null))}>Marcher à pied</button>
                )}
              </>
              );
            })()}

            {modal === "upkeep" && (
              <>
                <div className="modal-balance"><Wallet size={17} /><span>Ton portefeuille</span><strong>{formatCredits(player.credits)}</strong></div>
                {upkeepMode === "fuel" ? (
                  <p className="modal-intro">Station du Wouri · le plein coûte {FUEL_PRICE} cr par point d’essence et prend 5 minutes.</p>
                ) : (
                  <p className="modal-intro">Garage de Deido · la révision coûte {REPAIR_PRICE} cr par point d’état et prend 1 heure.</p>
                )}
                <div className="transport-list">
                  {player.vehicles.length === 0 && <p className="modal-intro">Tu ne possèdes aucun véhicule.</p>}
                  {player.vehicles.map((id) => {
                    const vehicle = VEHICLES.find((item) => item.id === id);
                    if (!vehicle) return null;
                    if (upkeepMode === "fuel" && !vehicle.needsFuel) {
                      return <div key={id} className="transport-row"><span>{vehicle.name}</span><small>N’utilise pas d’essence</small></div>;
                    }
                    const condition = vehicleCondition(player, id);
                    const value = upkeepMode === "fuel" ? condition.fuel : condition.condition;
                    return (
                      <button key={id} className="transport-row" onClick={() => handleUpkeep(id, upkeepMode)}>
                        <span>{vehicle.name} · {upkeepMode === "fuel" ? "Essence" : "État"} {Math.round(value)}%</span>
                        <small>{upkeepMode === "fuel" ? "Faire le plein" : "Réviser"}</small>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {modal === "skills" && (
              <>
                <div className="modal-balance"><Gauge size={17} /><span>Points disponibles</span><strong>{availableSkillPoints(player)}</strong></div>
                <p className="modal-intro">Chaque niveau donne un point. La conduite réduit l’usure et la consommation de 5 % par point. La défense améliore tes chances dans la rue.</p>
                <div className="transport-list">
                  {([
                    ["driving", "Conduite", Fuel],
                    ["defense", "Défense", Shield],
                  ] as const).map(([stat, label, Icon]) => (
                    <button key={stat} className="transport-row" onClick={() => handleSkill(stat)} disabled={availableSkillPoints(player) <= 0 || player.stats[stat] >= MAX_SKILL_LEVEL}>
                      <span><Icon size={15} /> {label}</span>
                      <small>{player.stats[stat]} / {MAX_SKILL_LEVEL} · +1</small>
                    </button>
                  ))}
                </div>
              </>
            )}

            {modal === "missions" && (
              <>
                <p className="modal-intro">{Object.values(player.missions).filter((item) => item.status === "active").length}/{MAX_ACTIVE_MISSIONS} missions en cours. Les étapes du chapitre se débloquent dans l’ordre. Les autres se prennent sur ce tableau.</p>
                {(["story", "daily", "career", "social"] as const).map((kind) => (
                  <div key={kind}>
                    <h3 className="transport-heading">{KIND_LABEL[kind]}</h3>
                    <div className="transport-list">
                      {MISSIONS.filter((item) => item.kind === kind).map((item) => {
                        const progress = player.missions[item.id];
                        const status = progress?.status ?? "available";
                        const done = missionProgress(player, item);
                        const takeable = item.kind !== "story" && status === "available";
                        const label = status === "success" ? "Réussie" : status === "failed" ? "Expirée" : status === "active" ? "En cours" : item.kind === "story" ? "Verrouillée" : "Accepter";
                        return (
                          <button key={item.id} className={`transport-row ${status === "active" ? "owned" : ""}`} disabled={!takeable} onClick={() => handleStartMission(item.id)}>
                            <span>{item.title} · {"★".repeat(item.difficulty)}<br /><small>{item.description}</small></span>
                            <small>{done}/{item.goal.target} · {label}<br />+{formatCredits(item.reward.credits)} · +{item.reward.xp} XP</small>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </>
            )}

            {modal === "district" && districtId && DISTRICT_SCENES[districtId] && (
              <>
                <p className="modal-intro">{districtReply ?? DISTRICT_SCENES[districtId].intro}</p>
                <div className="transport-list">
                  {DISTRICT_SCENES[districtId].options.map((option) => (
                    <button key={option.id} className="transport-row" onClick={() => handleDistrictOption(option.id)} disabled={player.credits < option.cost}>
                      <span>{option.label}</span>
                      <small>{option.minutes} min{option.cost > 0 ? ` · ${formatCredits(option.cost)}` : " · gratuit"}</small>
                    </button>
                  ))}
                </div>
                <button className="shop-social-button" onClick={() => setModal(null)}>Partir</button>
              </>
            )}

            {modal === "encounter" && encounterScript && (
              <>
                <p className="modal-intro"><strong>{encounterScript.attacker}</strong> : « {encounterScript.text} »</p>
                <div className="transport-list">
                  <button className="transport-row" onClick={() => handleEncounterChoice("pay")}>
                    <span>Donner 300 cr</span><small>Tu perds de l’argent et du moral</small>
                  </button>
                  <button className="transport-row" onClick={() => handleEncounterChoice("talk")}>
                    <span>Parler calmement</span><small>Dépend de ta réputation ({player.reputation}%)</small>
                  </button>
                  <button className="transport-row" onClick={() => handleEncounterChoice("weapon")}>
                    <span><Swords size={15} /> Riposter (non létal)</span>
                    <small>{encounterWeaponBonus(player) > 0 ? `Arme équipée · bonus +${encounterWeaponBonus(player)}` : "Sans arme : chances réduites"} · Défense {player.stats.defense}</small>
                  </button>
                  <button className="transport-row" onClick={() => handleEncounterChoice("flee")}>
                    <span>Fuir</span><small>Tu peux perdre un peu d’argent</small>
                  </button>
                </div>
              </>
            )}

            {modal === "shop" && (
              <>
                <div className="modal-balance"><Wallet size={17} /><span>Ton portefeuille</span><strong>{formatCredits(player.credits)}</strong></div>
                <p className="modal-intro">Achète une pièce, puis équipe-la depuis ton inventaire. Chaque article change ton avatar.</p>
                <button className="shop-social-button" onClick={() => openSocial("lea")}><Users size={16} /> Prendre des nouvelles de Léa <ArrowRight size={15} /></button>
                <div className="shop-grid">
                  {CATALOG.filter((item) => item.shop).map((item) => {
                    const owned = player.inventory.includes(item.id);
                    const equipped = player.equipped.includes(item.id);
                    return (
                      <article className="shop-item" key={item.id}>
                        <div className="item-visual" style={{ background: `${item.color}33`, color: item.color }}><Shirt size={30} /></div>
                        <div className="item-info"><h4>{item.name}</h4><p>{item.description}</p><span>{item.price.toLocaleString("fr-FR")} cr</span></div>
                        <button className={`item-button ${owned ? "owned" : ""}`} onClick={() => handleShopItem(item.id)}>
                          {owned ? equipped ? <><Check size={15} /> Équipé</> : "Équiper" : <><ShoppingBag size={15} /> Acheter</>}
                        </button>
                      </article>
                    );
                  })}
                </div>
              </>
            )}

            {modal === "inventory" && (
              <>
                <div className="inventory-profile">
                  <CharacterPortrait characterId={player.characterId} />
                  <div><small>{character.title}</small><h3>{character.name}</h3><p><Sparkles size={14} /> {character.perkName} · {character.perkDescription}</p></div>
                </div>
                <div className="inventory-list">
                  {player.inventory.map((itemId) => {
                    const item = ITEM_BY_ID[itemId];
                    if (!item) return null;
                    const equipped = player.equipped.includes(itemId);
                    return (
                      <div className="inventory-row" key={itemId}>
                        <div className="inventory-item-icon" style={{ background: `${item.color}33`, color: item.color }}>{item.slot === "mission" ? <Package size={20} /> : <Shirt size={20} />}</div>
                        <div><h4>{item.name}</h4><p>{item.description}</p></div>
                        {item.slot === "mission" ? <span className="mission-item-tag">MISSION</span> : (
                          <button className={`item-button ${equipped ? "owned" : ""}`} onClick={() => applyResult(equipItem(playerRef.current, itemId))}>
                            {equipped ? <><Check size={15} /> Équipé</> : "Équiper"}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
                <p className="modal-footnote">Les achats et la progression sont sauvegardés automatiquement.</p>
              </>
            )}

            {modal === "map" && (
              <div className="map-layout">
                <div className="map-canvas-wrap">
                  <svg className="city-map" viewBox="0 0 600 360" role="img" aria-label="Carte schématique de Douala">
                    <rect width="600" height="360" rx="20" fill="#d8e6cf" />
                    <path d="M0 150 H600 V205 H0Z M245 0 H300 V360 H245Z M0 285 H600 V320 H0Z" fill="#59636e" />
                    <path d="M0 140 H600 M0 215 H600 M235 0 V360 M310 0 V360" stroke="#eee7d8" strokeWidth="12" />
                    <path d="M0 335 Q150 305 300 335 T600 325 V360 H0Z" fill="#2a9d8f" />
                    <g fill="#f4d35e"><rect x="20" y="174" width="35" height="4" /><rect x="90" y="174" width="35" height="4" /><rect x="360" y="174" width="35" height="4" /><rect x="430" y="174" width="35" height="4" /></g>
                    <g fill="#e76f51"><rect x="55" y="45" width="115" height="65" rx="8" /><rect x="370" y="40" width="130" height="70" rx="8" /></g>
                    <g fill="#6c63ff"><rect x="55" y="225" width="105" height="45" rx="8" /></g>
                    <g fill="#80ed99"><rect x="370" y="225" width="120" height="45" rx="8" /></g>
                    <g fill="#a5d8ff"><rect x="520" y="225" width="55" height="45" rx="8" /></g>
                    {LOCATIONS.map((location) => (
                      <g key={location.id} transform={`translate(${location.x / 2000 * 600} ${location.y / 1400 * 360})`}>
                        <circle r="10" fill="#0b1220" stroke="#f4d35e" strokeWidth="3" />
                        <circle r="3" fill="#f4d35e" />
                      </g>
                    ))}
                    <g transform={`translate(${player.position.x / 2000 * 600} ${player.position.y / 1400 * 360})`}>
                      <circle r="13" fill="#6c63ff" opacity=".25" /><circle r="6" fill="#6c63ff" stroke="#fff" strokeWidth="2" />
                    </g>
                  </svg>
                  <span className="map-legend"><i /> Tu es ici</span>
                </div>
                <div className="map-locations">
                  <p>Clique sur un lieu pour ajouter un repère dans la ville.</p>
                  {LOCATIONS.map((location) => (
                    <button key={location.id} onClick={() => setWaypoint(location.id)}>
                      <MapPin size={17} /><span><strong>{location.name}</strong><small>{location.district}</small></span><Navigation size={16} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {modal === "pause" && (
              <div className="pause-content">
                <div className="pause-profile">
                  <CharacterPortrait characterId={player.characterId} />
                  <div><small>NIVEAU {level} · {character.title}</small><h3>{character.name}</h3><p>Jour {player.day} · {formatCredits(player.credits)}</p></div>
                </div>
                <div className="sync-code">
                  <small>Code de synchronisation</small>
                  <code>{syncCode ?? "indisponible"}</code>
                  <p>Garde ce code pour retrouver ta progression sur un autre appareil. Ne le partage pas.</p>
                  {syncCode && <button className="button button-secondary" onClick={() => navigator.clipboard?.writeText(syncCode)}>Copier le code</button>}
                </div>
                <div className="pause-actions">
                  <button className="button button-primary" onClick={() => setModal(null)}><Play size={17} /> Reprendre l’aventure</button>
                  <button className="button button-secondary" onClick={saveNow}><Save size={17} /> Sauvegarder maintenant</button>
                  <button className="button button-secondary" onClick={returnHome}><Home size={17} /> Retour à l’accueil</button>
                </div>
                {!confirmReset ? (
                  <button className="text-danger" onClick={() => setConfirmReset(true)}>Réinitialiser la partie</button>
                ) : (
                  <div className="reset-confirm"><p>Cette action effacera ta progression locale.</p><div><button onClick={() => setConfirmReset(false)}>Annuler</button><button onClick={resetGame}>Confirmer la réinitialisation</button></div></div>
                )}
              </div>
            )}

            {modal === "rest" && (
              <div className="dialogue-content rest-content">
                <div className="dialogue-icon"><Home size={30} /></div>
                <h3>Une pause bien méritée ?</h3>
                <p>Ta chambre t’attend à Akwa. Dormir jusqu’au lendemain restaure ton énergie et ton moral.</p>
                <div className="reward-row"><span><Zap size={16} /> +30 énergie</span><span><Sparkles size={16} /> +15 moral</span></div>
                <button className="button button-primary button-full" onClick={handleRest}>Dormir jusqu’à demain <ArrowRight size={17} /></button>
              </div>
            )}

            {modal === "airport" && (
              <div className="airport-content">
                <p className="modal-intro">Ton premier aéroport est ouvert comme horizon. Les voyages internationaux arrivent dans la prochaine étape.</p>
                <div className="destination-grid">
                  <div><span>FR</span><h4>Paris</h4><p>Nouvelles opportunités</p><small>À débloquer</small></div>
                  <div><span>JP</span><h4>Tokyo</h4><p>Technologie & culture</p><small>À débloquer</small></div>
                </div>
                <button className="button button-secondary button-full" onClick={() => setModal(null)}>Continuer à Douala</button>
              </div>
            )}

            {modal === "career" && <CareerModal player={player} onResult={(result) => applyResult(result)} />}

            {modal === "social" && (
              <SocialModal
                key={`${socialPerson}-${socialRestaurant}`}
                player={player}
                initialPerson={socialPerson}
                restaurant={socialRestaurant}
                onResult={(result) => { applyResult(result); }}
              />
            )}

            {modal === "mission" && (
              <MissionModal
                context={missionContext}
                player={player}
                onAccept={handleAcceptMission}
                onPickup={handlePickup}
                onComplete={handleCompleteMission}
                onWaypoint={() => setWaypoint(missionContext === "marche" ? "aicha" : "marche")}
                onSocial={() => openSocial("aicha")}
                onClose={() => setModal(null)}
              />
            )}

            {modal === "dialogue" && dialogue && (
              <div className="dialogue-content">
                <div className="dialogue-icon"><MapPin size={30} /></div>
                <h3>{dialogue.title}</h3>
                <p>{dialogue.text}</p>
                <button className="button button-primary button-full" onClick={() => setModal(null)}>C’est compris <Check size={17} /></button>
              </div>
            )}
          </ModalShell>
        )}

        {speech && (
          <div role="status" style={{ position: "fixed", left: "50%", transform: "translateX(-50%)", top: 96, zIndex: 60, maxWidth: 560, width: "calc(100% - 32px)", background: "rgba(11,18,32,0.94)", color: "#f4f1e8", padding: "12px 16px", borderRadius: 12, fontSize: 14, lineHeight: 1.4, boxShadow: "0 10px 30px rgba(0,0,0,0.35)" }}>
            <strong style={{ color: "#f4d35e", marginRight: 8 }}>{speech.speaker}</strong>{speech.text}
          </div>
        )}
        {toast && <div className="game-toast"><Check size={17} /><span>{toast}</span></div>}
      </div>
    </main>
  );
}

function getModalTitle(modal: ModalType, dialogue: Dialogue | null, socialRestaurant: boolean) {
  if (modal === "shop") return "Maison & Mode";
  if (modal === "transport") return "Ligne de bus";
  if (modal === "upkeep") return "Entretien";
  if (modal === "missions") return "Missions";
  if (modal === "skills") return "Compétences";
  if (modal === "inventory") return "Inventaire";
  if (modal === "map") return "Carte de Douala";
  if (modal === "pause") return "Pause";
  if (modal === "rest") return "Résidence Wouri";
  if (modal === "airport") return "Destinations";
  if (modal === "career") return "Agence Emploi";
  if (modal === "social") return socialRestaurant ? "Maquis du Wouri" : "Vie sociale";
  if (modal === "mission") return "Mission express";
  return dialogue?.title ?? "Douala";
}

function getModalEyebrow(modal: ModalType, dialogue: Dialogue | null, missionContext: MissionContext, socialRestaurant: boolean, inventoryCount: number) {
  if (modal === "shop") return "BOUTIQUE · BONANJO";
  if (modal === "transport") return "BUS · VÉHICULES · TRAJETS";
  if (modal === "upkeep") return "ESSENCE · RÉVISION";
  if (modal === "missions") return "CHAPITRE 1 · DE ZÉRO À UNE VIE DE RÊVE";
  if (modal === "skills") return "CONDUITE · DÉFENSE";
  if (modal === "inventory") return `${inventoryCount} ARTICLE(S)`;
  if (modal === "map") return "QUARTIERS & REPÈRES";
  if (modal === "pause") return "TON AVENTURE";
  if (modal === "rest") return "AKWA · TA MAISON";
  if (modal === "airport") return "VOYAGES · BIENTÔT";
  if (modal === "career") return "CARRIÈRE · FORMATIONS · PROMOTIONS";
  if (modal === "social") return socialRestaurant ? "RESTAURANT · RELATIONS" : "AMIS · SORTIES · ÉVÉNEMENTS";
  if (modal === "mission") return missionContext === "marche" ? "MARCHÉ CENTRAL" : "STUDIO NOMAD · AÏCHA";
  return dialogue?.eyebrow;
}

function MissionModal({ context, player, onAccept, onPickup, onComplete, onWaypoint, onSocial, onClose }: {
  context: MissionContext;
  player: PlayerState;
  onAccept: () => void;
  onPickup: () => void;
  onComplete: () => void;
  onWaypoint: () => void;
  onSocial: () => void;
  onClose: () => void;
}) {
  if (context === "marche") {
    return (
      <div className="dialogue-content">
        <div className="dialogue-icon"><Package size={30} /></div>
        <h3>Un colis pour Aïcha</h3>
        <p>Un colis portant le logo du Studio Nomad t’attend. Prends-le pour démarrer ta livraison.</p>
        <div className="reward-row"><span><Wallet size={16} /> Récompense · 3 000 cr</span><span><Clock size={16} /> +1 heure</span></div>
        <button className="button button-primary button-full" onClick={onPickup}>Prendre le colis <ArrowRight size={17} /></button>
        <button className="text-button" onClick={onClose}>Plus tard</button>
      </div>
    );
  }

  if (player.mission.status === "toPickup") {
    return (
      <div className="dialogue-content">
        <div className="dialogue-icon"><Navigation size={30} /></div>
        <h3>Direction le Marché Central</h3>
        <p>Le colis t’attend dans le quartier d’Akwa. Utilise la carte pour ajouter un repère si nécessaire.</p>
        <button className="button button-primary button-full" onClick={onWaypoint}>Ajouter un repère <MapPin size={17} /></button>
        <button className="text-button" onClick={onClose}>Fermer</button>
      </div>
    );
  }

  if (player.mission.status === "toDeliver") {
    return (
      <div className="dialogue-content">
        <div className="dialogue-icon"><Package size={30} /></div>
        <h3>Tu as le colis !</h3>
        <p>Aïcha attend ta livraison. Parle-lui d’abord, puis remets le colis. Cette mission consommera 10 points d’énergie.</p>
        <div className="reward-row"><span><Wallet size={16} /> +{player.characterId === "malik" ? "3 300" : "3 000"} cr</span><span><Sparkles size={16} /> +5 réputation</span></div>
        <button className="button button-primary button-full" onClick={onComplete}>Livrer le colis <Check size={17} /></button>
        <button className="shop-social-button" onClick={onSocial}><Users size={16} /> Prendre des nouvelles d’Aïcha <ArrowRight size={15} /></button>
        <button className="text-button" onClick={onClose}>Pas maintenant</button>
      </div>
    );
  }

  const completed = player.mission.status === "completed";
  return (
    <div className="dialogue-content mission-intro">
      <div className="dialogue-icon"><Sparkles size={30} /></div>
      <h3>{completed ? "Encore une livraison ?" : "Ta première mission à Douala"}</h3>
      <p>{completed ? "Aïcha a une autre livraison pour toi. Repars du Studio Nomad et rapporte +3 000 crédits." : "Aïcha a besoin d’un colis livré au Marché Central. C’est simple, rapide et rémunéré !"}</p>
      <div className="mission-steps"><span><b>1</b> Accepter</span><i /><span><b>2</b> Récupérer</span><i /><span><b>3</b> Livrer</span></div>
      <div className="reward-row"><span><Wallet size={16} /> {player.characterId === "malik" ? "3 300" : "3 000"} cr</span><span><Sparkles size={16} /> +60 XP</span></div>
      <button className="button button-primary button-full" onClick={onAccept}>{completed ? "Reprendre une livraison" : "Accepter la mission"} <ArrowRight size={17} /></button>
      <button className="shop-social-button" onClick={onSocial}><Users size={16} /> Prendre des nouvelles d’Aïcha <ArrowRight size={15} /></button>
    </div>
  );
}

function ModalShell({ title, eyebrow, onClose, children }: { title: string; eyebrow?: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="game-modal" role="dialog" aria-modal="true" aria-label={title}>
        <header className="modal-header"><div><small>{eyebrow}</small><h2>{title}</h2></div><button onClick={onClose} aria-label="Fermer"><X size={20} /></button></header>
        <div className="modal-body">{children}</div>
      </section>
    </div>
  );
}

function MobileControls({ onMove, onAction, nearby }: { onMove: (x: number, y: number) => void; onAction: () => void; nearby: NearbyInfo | null }) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const baseRef = useRef<HTMLDivElement>(null);

  const update = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = baseRef.current?.getBoundingClientRect();
    if (!rect) return;
    const rawX = event.clientX - (rect.left + rect.width / 2);
    const rawY = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(rawX, rawY) || 1;
    const max = 42;
    const scale = Math.min(1, max / length);
    const x = rawX * scale;
    const y = rawY * scale;
    setKnob({ x, y });
    onMove(x / max, y / max);
  };

  const release = () => {
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div className="mobile-controls">
      <div
        ref={baseRef}
        className="joystick"
        onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); update(event); }}
        onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) update(event); }}
        onPointerUp={release}
        onPointerCancel={release}
        aria-label="Joystick de déplacement"
      ><span style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} /></div>
      <button className={`mobile-action ${nearby ? "active" : ""}`} onClick={onAction} disabled={!nearby}>
        <Navigation size={22} /><span>{nearby ? nearby.action : "Interagir"}</span>
      </button>
    </div>
  );
}

