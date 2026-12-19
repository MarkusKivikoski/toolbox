import { useState } from "react";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import type { Dart } from "@/lib/darts";
import {
  createGame,
  finishGame,
  normalizeStoredGame,
  playOnForPlaces,
  throwDart,
  type GameConfig,
  type GameEvent,
  type GameState,
} from "@/lib/dartsGame";
import { GAME_STORAGE_KEY, LEGACY_GAME_STORAGE_KEY, type HapticKind } from "../constants";
import { triggerHaptic } from "../utils";

const LEGACY_GAME = { storageKey: LEGACY_GAME_STORAGE_KEY, migrate: normalizeStoredGame };

function hapticForEvent(event: GameEvent | null): HapticKind {
  if (!event) return "dart";
  if (event.kind === "bust") return "bust";
  return event.kind === "playingOn" ? "dart" : "checkout";
}

/**
 * The game in progress (persisted, so a reload or locked phone doesn't lose
 * it) plus an in-memory undo history. Every change — including stopping the
 * play-on early — goes through the history, so all of it can be undone.
 */
export function useDartsGame() {
  const {
    value: game,
    setValue: setGame,
    hydrated,
  } = useLocalStorageState<GameState | null>({
    storageKey: GAME_STORAGE_KEY,
    defaultValue: null,
    normalize: normalizeStoredGame,
    legacy: LEGACY_GAME,
  });
  const [history, setHistory] = useState<GameState[]>([]);

  /** Apply a transition and remember the old state; returns null if nothing changed. */
  function advance(transition: (current: GameState) => GameState): GameState | null {
    if (!game) return null;
    const next = transition(game);
    if (next === game) return null;
    setHistory((previous) => [...previous, game]);
    setGame(next);
    return next;
  }

  function recordDart(dart: Dart) {
    const next = advance((current) => throwDart(current, dart));
    if (next) triggerHaptic(hapticForEvent(next.lastEvent));
  }

  function undo() {
    const previous = history.at(-1);
    if (!previous) return;
    setGame(previous);
    setHistory(history.slice(0, -1));
    triggerHaptic("undo");
  }

  function startGame(config: GameConfig) {
    setHistory([]);
    setGame(createGame(config));
  }

  function rematch() {
    if (!game) return;
    startGame({
      startScore: game.startScore,
      outRule: game.outRule,
      format: game.format,
      playerNames: game.players.map((player) => player.name),
    });
  }

  function endGame() {
    setHistory([]);
    setGame(null);
  }

  return {
    game,
    hydrated,
    canUndo: history.length > 0,
    recordDart,
    undo,
    playOn: () => advance(playOnForPlaces),
    showStandings: () => advance(finishGame),
    startGame,
    rematch,
    endGame,
  };
}
