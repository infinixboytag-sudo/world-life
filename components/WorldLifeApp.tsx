"use client";

import { useEffect, useState } from "react";
import HomeScreen from "./HomeScreen";
import CharacterSelection from "./CharacterSelection";
import GameScreen from "./GameScreen";
import { getInitialState } from "@/game/logic";
import { clearGame, loadGame, saveGame } from "@/game/save";
import { fetchCloudSave, isValidSyncId, setSyncId } from "@/game/cloud";
import type { CharacterId, PlayerState } from "@/game/types";

type Screen = "home" | "select" | "game";

export default function WorldLifeApp() {
  const [screen, setScreen] = useState<Screen>("home");
  const [save, setSave] = useState<PlayerState | null>(null);
  const [gameState, setGameState] = useState<PlayerState | null>(null);

  useEffect(() => {
    setSave(loadGame());
  }, []);

  const startGame = (characterId: CharacterId) => {
    if (save && !window.confirm("Commencer une nouvelle partie remplacera ta sauvegarde actuelle. Continuer ?")) return;
    const initial = getInitialState(characterId);
    clearGame();
    setGameState(initial);
    setSave(initial);
    setScreen("game");
  };

  const continueGame = () => {
    const loaded = loadGame();
    if (!loaded) {
      setSave(null);
      return;
    }
    setGameState(loaded);
    setSave(loaded);
    setScreen("game");
  };

  // Restores the progression stored under a sync code, on this device.
  const restoreFromCode = async (code: string): Promise<string | null> => {
    if (!isValidSyncId(code)) return "Ce code n’est pas valide. Vérifie les caractères.";
    try {
      const cloud = await fetchCloudSave(code.trim());
      if (!cloud) return "Aucune sauvegarde trouvée pour ce code.";
      setSyncId(code);
      saveGame(cloud);
      setSave(cloud);
      setGameState(cloud);
      setScreen("game");
      return null;
    } catch {
      return "Impossible de joindre la sauvegarde cloud. Réessaie plus tard.";
    }
  };

  const exitGame = () => {
    setSave(loadGame());
    setGameState(null);
    setScreen("home");
  };

  const resetGame = () => {
    clearGame();
    setSave(null);
    setGameState(null);
    setScreen("home");
  };

  if (screen === "select") {
    return <CharacterSelection hasSave={Boolean(save)} onBack={() => setScreen("home")} onStart={startGame} />;
  }

  if (screen === "game" && gameState) {
    return <GameScreen initialState={gameState} onExit={exitGame} onReset={resetGame} />;
  }

  return <HomeScreen save={save} onStart={() => setScreen("select")} onContinue={continueGame} onRestore={restoreFromCode} />;
}
