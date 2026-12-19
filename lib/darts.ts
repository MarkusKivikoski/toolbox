// Pure X01 darts rules — no React, fully unit-testable. The turn-by-turn game
// state machine built on these rules lives in `lib/dartsGame.ts`.

export type OutRule = "double" | "single" | "master";

export type Multiplier = 1 | 2 | 3;

/** A single dart. `value` is 0 (miss), 1–20, or 25 (bull). `multiplier` is the ring. */
export type Dart = { value: number; multiplier: Multiplier };

export type MatchFormat =
  | { kind: "single" }
  | { kind: "legs"; legsToWin: number }
  | { kind: "sets"; legsPerSet: number; setsToWin: number };

export const MISS_VALUE = 0;
export const BULL_VALUE = 25;
export const HIGHEST_NUMBER = 20;
export const DARTS_PER_TURN = 3;

export const DEFAULT_START_SCORES = [501, 401, 301, 201];

/** Highest score that can be checked out in a single turn (T20 T20 Bull). */
export const MAX_CHECKOUT = 170;

export const OUT_RULE_LABELS: Record<OutRule, string> = {
  double: "Double out",
  single: "Single out",
  master: "Master out",
};

export function dartScore(dart: Dart): number {
  return dart.value * dart.multiplier;
}

/** Rejects impossible darts (e.g. triple bull, doubled miss, out-of-range values). */
export function isValidDart(dart: Dart): boolean {
  if (dart.value === MISS_VALUE) return dart.multiplier === 1; // a miss has no ring
  if (dart.value === BULL_VALUE) return dart.multiplier === 1 || dart.multiplier === 2;
  return Number.isInteger(dart.value) && dart.value >= 1 && dart.value <= HIGHEST_NUMBER;
}

/** Whether a dart can legally close out a leg under the given rule. */
export function isFinishingDart(dart: Dart, outRule: OutRule): boolean {
  if (dart.value === MISS_VALUE) return false;
  switch (outRule) {
    case "single":
      return true;
    case "double":
      return dart.multiplier === 2; // includes the bullseye (25×2 = 50)
    case "master":
      return dart.multiplier === 2 || dart.multiplier === 3;
  }
}

export type DartResult = { kind: "ok" | "win" | "bust"; remaining: number };

/**
 * Apply one dart to a remaining score. On a bust the returned `remaining` is the
 * pre-dart value; the caller is responsible for reverting to the start of the turn.
 */
export function applyDart(remaining: number, dart: Dart, outRule: OutRule): DartResult {
  const next = remaining - dartScore(dart);
  if (next === 0) {
    return isFinishingDart(dart, outRule)
      ? { kind: "win", remaining: 0 }
      : { kind: "bust", remaining };
  }
  if (next < 0) return { kind: "bust", remaining };
  // Can't leave 1 when a double (or triple) is required to finish.
  if (next === 1 && outRule !== "single") return { kind: "bust", remaining };
  return { kind: "ok", remaining: next };
}

/** Fold a whole turn (up to 3 darts) onto a starting score. Convenience for tests. */
export function applyTurn(
  startRemaining: number,
  darts: Dart[],
  outRule: OutRule,
): DartResult {
  let remaining = startRemaining;
  for (const dart of darts) {
    const result = applyDart(remaining, dart, outRule);
    if (result.kind === "bust") return { kind: "bust", remaining: startRemaining };
    if (result.kind === "win") return { kind: "win", remaining: 0 };
    remaining = result.remaining;
  }
  return { kind: "ok", remaining };
}

// ---------------------------------------------------------------------------
// Checkout suggestions
// ---------------------------------------------------------------------------

/**
 * Finishing doubles, best first. D20 and D16 lead because they're the doubles
 * players practise (and a single in the D16 bed still leaves D8, D4, …). Low
 * doubles come last among the numbers: steering a player onto D2 or D1 strands
 * them on a tiny score after a near-miss. The bull is the hardest target, so
 * it's only suggested when nothing else finishes in as few darts.
 */
const FINISHING_DOUBLE_PREFERENCE = [
  20, 16, 18, 12, 10, 8, 14, 19, 17, 15, 13, 11, 9, 6, 4, 7, 5, 3, 2, 1, BULL_VALUE,
];

/** Finishing ring preference: a single is the biggest target, then the doubles. */
const FINISHING_RING_PREFERENCE: Multiplier[] = [1, 2, 3];

/**
 * How hard a non-finishing "setup" dart is to hit, on the same scale as one
 * step down FINISHING_DOUBLE_PREFERENCE. A single is the biggest bed; aiming
 * a double just to set up another double is rarely worth it.
 */
const SETUP_RING_DIFFICULTY: Record<Multiplier, number> = { 1: 0, 3: 1, 2: 4 };
const OUTER_BULL_DIFFICULTY = 2;
const BULLSEYE_DIFFICULTY = 5;

/** Every scoring dart, highest number first. */
const SCORING_DARTS: Dart[] = [
  ...Array.from({ length: HIGHEST_NUMBER }, (_, offset) => HIGHEST_NUMBER - offset).flatMap(
    (value): Dart[] => [
      { value, multiplier: 3 },
      { value, multiplier: 2 },
      { value, multiplier: 1 },
    ],
  ),
  { value: BULL_VALUE, multiplier: 2 },
  { value: BULL_VALUE, multiplier: 1 },
];

function finishingNumberRank(dart: Dart): number {
  if (dart.multiplier === 2) return FINISHING_DOUBLE_PREFERENCE.indexOf(dart.value);
  // Singles and trebles (single/master out): higher numbers first, bull last.
  return dart.value === BULL_VALUE ? HIGHEST_NUMBER : HIGHEST_NUMBER - dart.value;
}

function setupDifficulty(dart: Dart): number {
  if (dart.value === BULL_VALUE) {
    return dart.multiplier === 2 ? BULLSEYE_DIFFICULTY : OUTER_BULL_DIFFICULTY;
  }
  return SETUP_RING_DIFFICULTY[dart.multiplier];
}

/**
 * Lexicographic cost of a route — lower is better, earlier entries dominate:
 * fewest darts, then the finishing ring, then how good the finishing double is
 * plus how hard the setup darts are, then the better double, then aiming big.
 */
function routeCost(route: Dart[]): number[] {
  const finisher = route[route.length - 1];
  const setupDarts = route.slice(0, -1);
  const finisherRank = finishingNumberRank(finisher);
  const setupCost = setupDarts.reduce((total, dart) => total + setupDifficulty(dart), 0);
  return [
    route.length,
    FINISHING_RING_PREFERENCE.indexOf(finisher.multiplier),
    finisherRank + setupCost,
    finisherRank,
    -(setupDarts.length > 0 ? dartScore(setupDarts[0]) : 0),
  ];
}

function compareCosts(first: number[], second: number[]): number {
  for (let index = 0; index < first.length; index += 1) {
    const difference = first[index] - second[index];
    if (difference !== 0) return difference;
  }
  return 0;
}

/** Highest-scoring setup dart first, then the finisher. */
const orderRoute = (setupDarts: Dart[], finisher: Dart): Dart[] => [
  ...[...setupDarts].sort((first, second) => dartScore(second) - dartScore(first)),
  finisher,
];

/** Every legal way to finish `remaining` in at most `dartsLeft` darts. */
function allCheckoutRoutes(remaining: number, dartsLeft: number, outRule: OutRule): Dart[][] {
  const finishers = SCORING_DARTS.filter((dart) => isFinishingDart(dart, outRule));
  const routes: Dart[][] = [];
  for (const finisher of finishers) {
    const setupTotal = remaining - dartScore(finisher);
    if (setupTotal === 0) routes.push([finisher]);
    if (setupTotal <= 0 || dartsLeft < 2) continue;
    SCORING_DARTS.forEach((firstSetup, firstIndex) => {
      const afterFirst = setupTotal - dartScore(firstSetup);
      if (afterFirst === 0) routes.push([firstSetup, finisher]);
      if (afterFirst <= 0 || dartsLeft < DARTS_PER_TURN) return;
      // Start at firstIndex so each unordered pair of setup darts is seen once.
      for (const secondSetup of SCORING_DARTS.slice(firstIndex)) {
        if (dartScore(secondSetup) === afterFirst) {
          routes.push(orderRoute([firstSetup, secondSetup], finisher));
        }
      }
    });
  }
  return routes;
}

/**
 * Ranked checkout routes for `remaining` with `dartsLeft` darts, best first,
 * at most `limit` of them. Fewest darts wins, then the best finishing double
 * (see FINISHING_DOUBLE_PREFERENCE), then the easiest setup darts. Each route
 * finishes on a different dart, so alternatives are genuinely different
 * plans rather than the same double reached a slightly different way.
 */
export function checkoutRoutes(
  remaining: number,
  dartsLeft: number,
  outRule: OutRule,
  limit: number,
): Dart[][] {
  if (remaining <= 0 || remaining > MAX_CHECKOUT || dartsLeft <= 0) return [];
  const bestByFinisher = new Map<string, { route: Dart[]; cost: number[] }>();
  for (const route of allCheckoutRoutes(remaining, dartsLeft, outRule)) {
    const finisherKey = dartLabel(route[route.length - 1]);
    const cost = routeCost(route);
    const best = bestByFinisher.get(finisherKey);
    if (!best || compareCosts(cost, best.cost) < 0) {
      bestByFinisher.set(finisherKey, { route, cost });
    }
  }
  return [...bestByFinisher.values()]
    .sort((first, second) => compareCosts(first.cost, second.cost))
    .slice(0, limit)
    .map((candidate) => candidate.route);
}

export function dartLabel(dart: Dart): string {
  if (dart.value === MISS_VALUE) return "Miss";
  if (dart.value === BULL_VALUE) return dart.multiplier === 2 ? "Bull" : "25";
  const prefix = dart.multiplier === 3 ? "T" : dart.multiplier === 2 ? "D" : "";
  return `${prefix}${dart.value}`;
}

export function checkoutLabel(darts: Dart[]): string {
  return darts.map(dartLabel).join(" ");
}

// ---------------------------------------------------------------------------
// Legs, sets and throwing order
// ---------------------------------------------------------------------------

export type Standing = { legs: number; sets: number };

export type LegWinResult = {
  standings: Standing[];
  isSetWon: boolean;
  isMatchOver: boolean;
};

/** Update standings after a leg is won and report whether a set/match ended. */
export function applyLegWin(
  standings: Standing[],
  winnerIndex: number,
  format: MatchFormat,
): LegWinResult {
  const next = standings.map((standing) => ({ ...standing }));
  next[winnerIndex].legs += 1;

  if (format.kind === "single") {
    return { standings: next, isSetWon: false, isMatchOver: true };
  }
  if (format.kind === "legs") {
    return {
      standings: next,
      isSetWon: false,
      isMatchOver: next[winnerIndex].legs >= format.legsToWin,
    };
  }
  if (next[winnerIndex].legs < format.legsPerSet) {
    return { standings: next, isSetWon: false, isMatchOver: false };
  }
  next.forEach((standing) => (standing.legs = 0));
  next[winnerIndex].sets += 1;
  return {
    standings: next,
    isSetWon: true,
    isMatchOver: next[winnerIndex].sets >= format.setsToWin,
  };
}

/** Index of the player who throws first in a given (zero-based) leg number. */
export function legStarterIndex(
  initialStarter: number,
  legNumber: number,
  playerCount: number,
): number {
  return (initialStarter + legNumber) % playerCount;
}
