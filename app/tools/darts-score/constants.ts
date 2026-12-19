import type { MatchSettings } from "@/lib/dartsGame";

export const ROSTER_STORAGE_KEY = "toolbox.darts-score.roster.v1";
export const SETTINGS_STORAGE_KEY = "toolbox.darts-score.config.v1";
/** v2 renamed fields (`multiplier`, `isBust`, …) and replaced the phase flags with `phase`. */
export const GAME_STORAGE_KEY = "toolbox.darts-score.game.v2";
export const LEGACY_GAME_STORAGE_KEY = "toolbox.darts-score.game.v1";

export const DEFAULT_MATCH_SETTINGS: MatchSettings = {
  startScore: 501,
  outRule: "double",
  format: { kind: "single" },
};

/** Shown for 1st–3rd place; later places fall back to "4th", "5th", … */
export const MEDALS = ["🥇", "🥈", "🥉"];

/** Breathing room between the active card and the pinned keypad when scrolling to it. */
export const ACTIVE_CARD_GAP_PX = 8;

/** The suggested checkout plus up to two alternatives. */
export const CHECKOUT_ROUTE_LIMIT = 3;

export type HapticKind = "dart" | "toggle" | "undo" | "bust" | "checkout";

/** Vibration patterns in ms — alternating buzz / pause. */
export const HAPTIC_PATTERNS: Record<HapticKind, VibratePattern> = {
  dart: 15,
  toggle: 8,
  undo: [20, 70, 20],
  bust: [60, 60, 60],
  checkout: [30, 50, 30, 50, 120],
};

/** Shared look for every key on the number pad. */
export const PAD_KEY_CLASS =
  "flex h-11 items-center justify-center rounded-lg border text-base font-semibold tabular-nums transition-colors select-none sm:h-12";

export const PAD_NUMBER_KEY_CLASS =
  "border-zinc-200 bg-zinc-50 active:bg-emerald-100 hover:bg-emerald-50 hover:text-emerald-700 dark:border-zinc-700 dark:bg-zinc-800 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300";

export const PRIMARY_BUTTON_CLASS =
  "flex-1 rounded-xl bg-emerald-600 py-3 text-base font-semibold text-white transition-colors hover:bg-emerald-500";

export const SECONDARY_BUTTON_CLASS =
  "flex-1 rounded-xl border border-zinc-300 bg-white py-3 text-base font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800";

export const UNDO_BUTTON_CLASS =
  "w-full rounded-xl border border-amber-300 bg-amber-50 py-2.5 text-sm font-semibold text-amber-700 transition-colors hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300";
