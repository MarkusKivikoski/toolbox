import { OUT_RULE_LABELS, type MatchFormat } from "@/lib/darts";
import type { GameEvent, GamePlayer, GameState } from "@/lib/dartsGame";
import { ordinal } from "./utils";

export const COPY = {
  loading: "Loading…",
  endGame: "End game",
  stopPlayingOn: "Stop & show standings",
  confirmEndGame: "End the game now? The current scores will be lost.",
  confirmStopPlayingOn:
    "Stop playing on and show the standings as they are? You can undo this.",
  playOnForPlaces: "Play on for places",
  rematch: "Rematch",
  newGame: "New game",
  undo: "↶ Undo",
  checkout: "Checkout",
  alternativesPrefix: "or",
  thisTurn: "this turn",
  last: "Last",
  bust: "Bust",
  legs: "Legs",
  sets: "Sets",
  miss: "Miss",
  double: "Double",
  triple: "Triple",
  outerBull: "25",
  bullseye: "Bull",
  finalStandings: "Final standings",
};

export type EventTone = "bust" | "success" | "neutral";

export const EVENT_TONE_CLASSES: Record<EventTone, string> = {
  bust: "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  success:
    "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  neutral:
    "border-zinc-200 bg-white text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200",
};

export function eventTone(event: GameEvent): EventTone {
  if (event.kind === "bust") return "bust";
  return event.kind === "playingOn" ? "neutral" : "success";
}

export function eventMessage(event: GameEvent, players: GamePlayer[]): string {
  switch (event.kind) {
    case "bust":
      return `${players[event.playerIndex].name} bust — back to ${event.backTo}`;
    case "legWon":
      return `${players[event.playerIndex].name} wins the leg!`;
    case "setWon":
      return `${players[event.playerIndex].name} takes the set!`;
    case "matchWon":
      return event.canPlayOn
        ? `🏆 ${players[event.playerIndex].name} wins! Play on for places?`
        : `🏆 ${players[event.playerIndex].name} wins!`;
    case "placeDecided":
      return `${players[event.playerIndex].name} finishes ${ordinal(event.place)}`;
    case "standingsDecided":
      return "Final standings decided!";
    case "playingOn":
      return "Playing on for places — keep throwing!";
  }
}

/** Status line when no event is showing, e.g. right after a reload. */
export function idleStatus(game: GameState): string {
  switch (game.phase) {
    case "playing":
    case "placesPlay":
      return `${game.players[game.currentPlayer].name} to throw`;
    case "matchWon":
      return `🏆 ${game.players[game.finishOrder[0]].name} wins! Play on for places?`;
    case "finished":
      return COPY.finalStandings;
  }
}

export function formatLabel(format: MatchFormat): string {
  if (format.kind === "single") return "Single leg";
  if (format.kind === "legs") return `First to ${format.legsToWin} legs`;
  return `Sets · ${format.legsPerSet} legs/set, first to ${format.setsToWin}`;
}

export const matchSummary = (game: GameState): string =>
  [game.startScore, OUT_RULE_LABELS[game.outRule], formatLabel(game.format)].join(" · ");
