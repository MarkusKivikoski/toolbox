"use client";

import type { GameState } from "@/lib/dartsGame";
import { COPY, matchSummary } from "../copy";

/**
 * Match settings plus the "end" control, kept up here — well away from the
 * keypad — so a stray tap while scoring can't end the game.
 */
export default function GameInfoBar({
  game,
  onEndGame,
  onStopPlayingOn,
}: {
  game: GameState;
  onEndGame: () => void;
  onStopPlayingOn: () => void;
}) {
  const endAction =
    game.phase === "playing"
      ? { label: COPY.endGame, question: COPY.confirmEndGame, onConfirm: onEndGame }
      : game.phase === "placesPlay"
        ? { label: COPY.stopPlayingOn, question: COPY.confirmStopPlayingOn, onConfirm: onStopPlayingOn }
        : null;

  function handleEndClick() {
    if (endAction && window.confirm(endAction.question)) endAction.onConfirm();
  }

  return (
    <div className="flex items-center justify-between gap-3 text-xs text-zinc-500">
      <span className="min-w-0 truncate">{matchSummary(game)}</span>
      {endAction && (
        <button
          type="button"
          onClick={handleEndClick}
          className="shrink-0 rounded-lg border border-zinc-300 px-3 py-1.5 font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          {endAction.label}
        </button>
      )}
    </div>
  );
}
