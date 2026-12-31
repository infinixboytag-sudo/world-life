"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type { Game } from "phaser";
import type DoualaScene from "@/game/DoualaScene";
import type { NearbyInfo, PlayerState } from "@/game/types";

export interface GameCanvasHandle {
  interact: () => void;
  setJoystick: (x: number, y: number) => void;
  setUiBlocked: (blocked: boolean) => void;
  getPosition: () => { x: number; y: number };
  setWaypoint: (id: string) => void;
  moveTo: (x: number, y: number) => void;
}

interface GameCanvasProps {
  initialState: PlayerState;
  state: PlayerState;
  onInteraction: (id: string) => void;
  onNearbyChange: (nearby: NearbyInfo | null) => void;
  onDrive: (pixels: number) => void;
  onEncounter: () => void;
}

const GameCanvas = forwardRef<GameCanvasHandle, GameCanvasProps>(function GameCanvas(
  { initialState, state, onInteraction, onNearbyChange, onDrive, onEncounter },
  ref,
) {
  const parentRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Game | null>(null);
  const sceneRef = useRef<DoualaScene | null>(null);
  const interactionRef = useRef(onInteraction);
  const nearbyRef = useRef(onNearbyChange);
  const driveRef = useRef(onDrive);
  const encounterRef = useRef(onEncounter);

  useEffect(() => { interactionRef.current = onInteraction; }, [onInteraction]);
  useEffect(() => { nearbyRef.current = onNearbyChange; }, [onNearbyChange]);
  useEffect(() => { driveRef.current = onDrive; }, [onDrive]);
  useEffect(() => { encounterRef.current = onEncounter; }, [onEncounter]);

  useImperativeHandle(ref, () => ({
    interact: () => sceneRef.current?.interactNearest(),
    setJoystick: (x, y) => sceneRef.current?.setJoystick(x, y),
    setUiBlocked: (blocked) => sceneRef.current?.setUiBlocked(blocked),
    getPosition: () => sceneRef.current?.getPosition() ?? initialState.position,
    setWaypoint: (id) => sceneRef.current?.setWaypoint(id),
    moveTo: (x, y) => sceneRef.current?.moveTo(x, y),
  }), [initialState.position]);

  useEffect(() => {
    let cancelled = false;
    let game: Game | null = null;

    async function boot() {
      const [Phaser, sceneModule] = await Promise.all([import("phaser"), import("@/game/DoualaScene")]);
      if (cancelled || !parentRef.current) return;
      const scene = new sceneModule.default();
      scene.initialState = initialState;
      scene.onInteraction = (id) => interactionRef.current(id);
      scene.onNearbyChange = (nearby) => nearbyRef.current(nearby);
      scene.onDrive = (pixels) => driveRef.current(pixels);
      scene.onEncounter = () => encounterRef.current();
      sceneRef.current = scene;

      game = new Phaser.Game({
        type: Phaser.CANVAS,
        parent: parentRef.current,
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#b8d8b0",
        scene: [scene],
        scale: {
          mode: Phaser.Scale.RESIZE,
          autoCenter: Phaser.Scale.NO_CENTER,
        },
        input: { activePointers: 1 },
        fps: { min: 1, smoothStep: false },
        render: { antialias: true, pixelArt: false, powerPreference: "high-performance" },
      });
      gameRef.current = game;
    }

    void boot();
    return () => {
      cancelled = true;
      sceneRef.current = null;
      gameRef.current = null;
      if (game) game.destroy(true);
    };
    // The canvas is intentionally created once per game session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sceneRef.current?.syncState(state);
  }, [state]);

  return <div ref={parentRef} className="game-canvas" aria-label="Carte interactive de Douala" />;
});

export default GameCanvas;
