import { describe, it, expect } from "vitest";
import {
  applyDart,
  applyLegWin,
  applyTurn,
  checkoutLabel,
  checkoutRoutes,
  isValidDart,
  legStarterIndex,
  MAX_CHECKOUT,
  type Dart,
} from "@/lib/darts";

const ROUTE_LIMIT = 3;

const single = (value: number): Dart => ({ value, multiplier: 1 });
const double = (value: number): Dart => ({ value, multiplier: 2 });
const treble = (value: number): Dart => ({ value, multiplier: 3 });

const labels = (remaining: number, dartsLeft = 3, outRule: "double" | "single" | "master" = "double") =>
  checkoutRoutes(remaining, dartsLeft, outRule, ROUTE_LIMIT).map(checkoutLabel);

describe("isValidDart", () => {
  it("rejects a treble bull and a doubled miss", () => {
    expect(isValidDart({ value: 25, multiplier: 3 })).toBe(false);
    expect(isValidDart({ value: 0, multiplier: 2 })).toBe(false);
    expect(isValidDart({ value: 21, multiplier: 1 })).toBe(false);
    expect(isValidDart(treble(20))).toBe(true);
  });
});

describe("applyDart", () => {
  it("only finishes on a double under double out", () => {
    expect(applyDart(40, double(20), "double").kind).toBe("win");
    expect(applyDart(20, single(20), "double").kind).toBe("bust");
    expect(applyDart(20, single(20), "single").kind).toBe("win");
    expect(applyDart(60, treble(20), "master").kind).toBe("win");
  });

  it("busts when leaving 1 unless single out", () => {
    expect(applyDart(21, single(20), "double").kind).toBe("bust");
    expect(applyDart(21, single(20), "single")).toEqual({ kind: "ok", remaining: 1 });
  });

  it("busts when going below zero", () => {
    expect(applyDart(10, single(20), "double")).toEqual({ kind: "bust", remaining: 10 });
  });
});

describe("checkoutRoutes", () => {
  it("steers toward a high double instead of a tiny one", () => {
    // The old suggester picked the biggest first dart: 19 D2, 19 D11, T19 D2.
    expect(labels(23)[0]).toBe("3 D10");
    expect(labels(41)[0]).toBe("1 D20");
    expect(labels(61)[0]).toBe("T7 D20");
  });

  it("matches the classic finishes", () => {
    expect(labels(170)[0]).toBe("T20 T20 Bull");
    expect(labels(100)[0]).toBe("T20 D20");
    expect(labels(62)[0]).toBe("T10 D16");
    expect(labels(140)[0]).toBe("T20 T16 D16");
  });

  it("doesn't aim a double as a setup dart when a treble works", () => {
    expect(labels(66)[0]).toBe("T10 D18");
    expect(labels(123)[0]).toBe("T20 T9 D18");
  });

  it("prefers fewer darts, then offers alternatives ending on other doubles", () => {
    expect(labels(50)).toEqual(["Bull", "10 D20", "18 D16"]);
    const finishers = labels(41).map((route) => route.split(" ").at(-1));
    expect(new Set(finishers).size).toBe(finishers.length);
  });

  it("respects the darts left in the turn", () => {
    expect(labels(50, 1)).toEqual(["Bull"]);
    expect(labels(41, 1)).toEqual([]);
    expect(labels(101, 2)).toEqual(["T17 Bull"]);
  });

  it("has no route for the bogey numbers or out of range", () => {
    for (const bogey of [159, 162, 163, 165, 166, 168, 169]) expect(labels(bogey)).toEqual([]);
    expect(labels(MAX_CHECKOUT + 1)).toEqual([]);
    expect(labels(1)).toEqual([]);
  });

  it("follows single and master out rules", () => {
    expect(labels(20, 3, "single")[0]).toBe("20");
    expect(labels(60, 3, "master")[0]).toBe("T20");
  });

  it("only ever suggests routes that actually check out", () => {
    for (let remaining = 2; remaining <= MAX_CHECKOUT; remaining += 1) {
      for (const dartsLeft of [1, 2, 3]) {
        for (const route of checkoutRoutes(remaining, dartsLeft, "double", ROUTE_LIMIT)) {
          expect(route.length).toBeLessThanOrEqual(dartsLeft);
          expect(applyTurn(remaining, route, "double").kind).toBe("win");
        }
      }
    }
  });
});

describe("applyLegWin", () => {
  it("ends a single-leg match on the first leg", () => {
    const result = applyLegWin([{ legs: 0, sets: 0 }, { legs: 0, sets: 0 }], 1, { kind: "single" });
    expect(result.isMatchOver).toBe(true);
    expect(result.standings[1].legs).toBe(1);
  });

  it("awards a set and resets legs once a player reaches the legs per set", () => {
    const result = applyLegWin(
      [{ legs: 1, sets: 0 }, { legs: 1, sets: 0 }],
      0,
      { kind: "sets", legsPerSet: 2, setsToWin: 2 },
    );
    expect(result.isSetWon).toBe(true);
    expect(result.isMatchOver).toBe(false);
    expect(result.standings).toEqual([{ legs: 0, sets: 1 }, { legs: 0, sets: 0 }]);
  });
});

describe("legStarterIndex", () => {
  it("rotates the starter each leg", () => {
    expect([0, 1, 2, 3].map((legNumber) => legStarterIndex(0, legNumber, 3))).toEqual([0, 1, 2, 0]);
  });
});
