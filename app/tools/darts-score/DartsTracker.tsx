"use client";

import type { ReactNode } from "react";
import type { GameConfig } from "@/lib/dartsGame";
import { COPY } from "./copy";
import { useDartsGame } from "./hooks/useDartsGame";
import { usePersistedDartsSetup } from "./hooks/usePersistedDartsSetup";
import GameSetup from "./components/GameSetup";
import GameView from "./components/GameView";

/**
 * Setup screen until a game starts, then the game view. `intro` (the page's
 * title and description) only shows on the setup screen, so a game in
 * progress gets the whole screen.
 */
export default function DartsTracker({ intro }: { intro: ReactNode }) {
  const { roster, settings, addPlayer, removePlayer, saveSettings } = usePersistedDartsSetup();
  const {
    game,
    hydrated,
    canUndo,
    recordDart,
    undo,
    playOn,
    showStandings,
    startGame,
    rematch,
    endGame,
  } = useDartsGame();

  function handleStart(config: GameConfig) {
    saveSettings(config);
    startGame(config);
  }

  if (!hydrated) {
    return <div className="text-sm text-zinc-500">{COPY.loading}</div>;
  }

  if (!game) {
    return (
      <>
        {intro}
        <GameSetup
          roster={roster}
          defaults={settings}
          onAddPlayer={addPlayer}
          onRemovePlayer={removePlayer}
          onStart={handleStart}
        />
      </>
    );
  }

  return (
    <GameView
      game={game}
      canUndo={canUndo}
      onDart={recordDart}
      onUndo={undo}
      onPlayOn={playOn}
      onShowStandings={showStandings}
      onEndGame={endGame}
      onRematch={rematch}
    />
  );
}
