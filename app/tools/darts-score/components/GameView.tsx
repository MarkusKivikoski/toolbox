"use client";

import { useRef } from "react";
import type { Dart } from "@/lib/darts";
import { isAcceptingDarts, type GameState } from "@/lib/dartsGame";
import { COPY } from "../copy";
import { ACTIVE_CARD_GAP_PX } from "../constants";
import { useElementHeight } from "../hooks/useElementHeight";
import GameInfoBar from "./GameInfoBar";
import MatchActions from "./MatchActions";
import NumberPad from "./NumberPad";
import PlayerList from "./PlayerList";
import StatusStrip from "./StatusStrip";

/**
 * Fixed (not sticky) to the bottom of the screen, so the keys never shift
 * under a thumb when the player list grows or shrinks; a spacer of the same
 * height keeps the last card scrollable above it.
 */
const BOTTOM_PANEL_CLASS =
  "fixed inset-x-0 bottom-0 z-10 border-t border-zinc-200/70 bg-zinc-50/90 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur dark:border-zinc-800/70 dark:bg-zinc-950/90";

/** Lines the panel's contents up with the page column above it. */
const BOTTOM_PANEL_CONTENT_CLASS = "mx-auto w-full max-w-4xl px-4 sm:px-6";

export default function GameView({
  game,
  canUndo,
  onDart,
  onUndo,
  onPlayOn,
  onShowStandings,
  onEndGame,
  onRematch,
}: {
  game: GameState;
  canUndo: boolean;
  onDart: (dart: Dart) => void;
  onUndo: () => void;
  onPlayOn: () => void;
  onShowStandings: () => void;
  onEndGame: () => void;
  onRematch: () => void;
}) {
  const bottomPanelRef = useRef<HTMLDivElement>(null);
  const bottomPanelHeight = useElementHeight(bottomPanelRef);

  return (
    <div className="space-y-3">
      <GameInfoBar game={game} onEndGame={onEndGame} onStopPlayingOn={onShowStandings} />
      <PlayerList game={game} scrollMarginBottom={bottomPanelHeight + ACTIVE_CARD_GAP_PX} />

      <div aria-hidden style={{ height: bottomPanelHeight }} />
      <div ref={bottomPanelRef} className={BOTTOM_PANEL_CLASS}>
        <div className={BOTTOM_PANEL_CONTENT_CLASS}>
          <StatusStrip game={game} />
          {isAcceptingDarts(game) ? (
            <NumberPad onDart={onDart} onUndo={onUndo} canUndo={canUndo} />
          ) : game.phase === "matchWon" ? (
            <MatchActions
              primary={{ label: COPY.playOnForPlaces, onClick: onPlayOn }}
              secondary={{ label: COPY.endGame, onClick: onShowStandings }}
              canUndo={canUndo}
              onUndo={onUndo}
            />
          ) : (
            <MatchActions
              primary={{ label: COPY.rematch, onClick: onRematch }}
              secondary={{ label: COPY.newGame, onClick: onEndGame }}
              canUndo={canUndo}
              onUndo={onUndo}
            />
          )}
        </div>
      </div>
    </div>
  );
}
