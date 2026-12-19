import { describe, it, expect } from "vitest";
import type { Dart } from "@/lib/darts";
import {
  createGame,
  finishGame,
  normalizeMatchSettings,
  normalizeStoredGame,
  playOnForPlaces,
  throwDart,
  type GameState,
} from "@/lib/dartsGame";

// 40 under double out: one D20 checks out, which keeps the scenarios short.
const QUICK_START = 40;
const CHECKOUT: Dart = { value: 20, multiplier: 2 };
const MISS: Dart = { value: 0, multiplier: 1 };

const newGame = (playerNames: string[], startScore = QUICK_START) =>
  createGame({ startScore, outRule: "double", format: { kind: "single" }, playerNames });

const throwAll = (game: GameState, darts: Dart[]) => darts.reduce(throwDart, game);
const missTurn = (game: GameState) => throwAll(game, [MISS, MISS, MISS]);
const currentName = (game: GameState) => game.players[game.currentPlayer].name;
const finishNames = (game: GameState) => game.finishOrder.map((index) => game.players[index].name);

describe("throwDart", () => {
  it("passes the turn after three darts and logs the turn", () => {
    const game = throwAll(newGame(["Anna", "Ben"], 501), [
      { value: 20, multiplier: 3 },
      { value: 20, multiplier: 1 },
      { value: 5, multiplier: 1 },
    ]);
    expect(currentName(game)).toBe("Ben");
    expect(game.players[0].remaining).toBe(416);
    expect(game.turns).toEqual([
      expect.objectContaining({ playerIndex: 0, scored: 85, isBust: false }),
    ]);
  });

  it("reverts a bust to the start of the turn and moves on", () => {
    const game = throwAll(newGame(["Anna", "Ben"]), [
      { value: 10, multiplier: 1 },
      { value: 20, multiplier: 3 },
    ]);
    expect(game.players[0].remaining).toBe(QUICK_START);
    expect(currentName(game)).toBe("Ben");
    expect(game.lastEvent).toEqual({ kind: "bust", playerIndex: 0, backTo: QUICK_START });
    expect(game.turns.at(-1)).toEqual(expect.objectContaining({ isBust: true, scored: 0 }));
  });

  it("never mutates the game it was given, so undo can keep old states", () => {
    const before = newGame(["Anna", "Ben"]);
    const snapshot = structuredClone(before);
    throwAll(before, [MISS, CHECKOUT]);
    expect(before).toEqual(snapshot);
  });

  it("ignores darts once the match is decided", () => {
    const won = throwDart(newGame(["Anna", "Ben", "Cara"]), CHECKOUT);
    expect(won.phase).toBe("matchWon");
    expect(throwDart(won, CHECKOUT)).toBe(won);
  });

  it("resets scores and rotates the starter after a leg in a legs match", () => {
    const game = createGame({
      startScore: QUICK_START,
      outRule: "double",
      format: { kind: "legs", legsToWin: 2 },
      playerNames: ["Anna", "Ben"],
    });
    const afterLeg = throwDart(game, CHECKOUT);
    expect(afterLeg.phase).toBe("playing");
    expect(afterLeg.players.map((player) => player.legs)).toEqual([1, 0]);
    expect(afterLeg.players.map((player) => player.remaining)).toEqual([QUICK_START, QUICK_START]);
    expect(currentName(afterLeg)).toBe("Ben");
    expect(afterLeg.lastEvent).toEqual({ kind: "legWon", playerIndex: 0 });
  });
});

describe("match end and playing on for places", () => {
  it("finishes a two-player match straight away — second place is obvious", () => {
    const game = throwDart(newGame(["Anna", "Ben"]), CHECKOUT);
    expect(game.phase).toBe("finished");
    expect(finishNames(game)).toEqual(["Anna", "Ben"]);
    expect(game.lastEvent).toEqual({ kind: "matchWon", playerIndex: 0, canPlayOn: false });
  });

  it("keeps a five-player game going until only one player hasn't checked out", () => {
    let game = newGame(["Anna", "Ben", "Cara", "Dan", "Eve"]);
    game = throwDart(game, CHECKOUT); // Anna wins the match
    expect(game.phase).toBe("matchWon");

    game = playOnForPlaces(game);
    expect(game.phase).toBe("placesPlay");
    expect(currentName(game)).toBe("Ben");

    game = missTurn(game); // Ben
    game = throwDart(game, CHECKOUT); // Cara takes 2nd
    expect(game.lastEvent).toEqual({ kind: "placeDecided", playerIndex: 2, place: 2 });
    expect(currentName(game)).toBe("Dan");

    game = missTurn(game); // Dan
    game = missTurn(game); // Eve
    expect(currentName(game)).toBe("Ben"); // skips Anna and Cara
    game = missTurn(game); // Ben
    game = throwDart(game, CHECKOUT); // Dan takes 3rd
    expect(game.phase).toBe("placesPlay");
    expect(currentName(game)).toBe("Eve");

    game = throwDart(game, CHECKOUT); // Eve takes 4th, Ben is last
    expect(game.phase).toBe("finished");
    expect(finishNames(game)).toEqual(["Anna", "Cara", "Dan", "Eve", "Ben"]);
    expect(game.lastEvent).toEqual({ kind: "standingsDecided" });
  });

  it("stops early only when asked, leaving unfinished players unranked", () => {
    let game = playOnForPlaces(throwDart(newGame(["Anna", "Ben", "Cara"]), CHECKOUT));
    game = finishGame(game);
    expect(game.phase).toBe("finished");
    expect(finishNames(game)).toEqual(["Anna"]);
  });

  it("can't finish a game that's still in normal play", () => {
    const game = newGame(["Anna", "Ben"]);
    expect(finishGame(game)).toBe(game);
  });
});

describe("normalizeStoredGame", () => {
  it("returns null for the between-games null and for junk", () => {
    expect(normalizeStoredGame(null)).toBeNull();
    expect(normalizeStoredGame({ players: "nope" })).toBeNull();
    expect(normalizeStoredGame("501")).toBeNull();
  });

  it("round-trips a current save", () => {
    const game = missTurn(newGame(["Anna", "Ben"], 501));
    expect(normalizeStoredGame(JSON.parse(JSON.stringify(game)))).toEqual(game);
  });

  it("migrates a v1 save that was playing on for places", () => {
    const legacy = {
      startScore: 301,
      outRule: "double",
      format: { kind: "single" },
      initialStarter: 0,
      players: [
        { name: "Anna", remaining: 0, legs: 1, sets: 0 },
        { name: "Ben", remaining: 120, legs: 0, sets: 0 },
        { name: "Cara", remaining: 80, legs: 0, sets: 0 },
      ],
      legNumber: 0,
      current: 2,
      turnStartRemaining: 80,
      currentDarts: [{ value: 20, mult: 3 }],
      turns: [{ player: 1, leg: 0, darts: [{ value: 20, mult: 1 }], scored: 0, bust: true }],
      winner: 0,
      finishOrder: [0],
      placesMode: true,
      placesEnded: false,
      message: "Playing on for places — keep throwing!",
    };
    const game = normalizeStoredGame(legacy);
    expect(game?.phase).toBe("placesPlay");
    expect(game?.currentPlayer).toBe(2);
    expect(game?.currentDarts).toEqual([{ value: 20, multiplier: 3 }]);
    expect(game?.turns).toEqual([
      { playerIndex: 1, legNumber: 0, darts: [{ value: 20, multiplier: 1 }], scored: 0, isBust: true },
    ]);
    expect(game?.lastEvent).toBeNull();
  });

  it("treats a v1 save with a winner and no placesEnded flag as finished", () => {
    const game = normalizeStoredGame({
      startScore: 501,
      outRule: "double",
      format: { kind: "single" },
      players: [{ name: "Anna", remaining: 0, legs: 1, sets: 0 }],
      winner: 0,
    });
    expect(game?.phase).toBe("finished");
    expect(game?.finishOrder).toEqual([0]);
  });
});

describe("normalizeMatchSettings", () => {
  const fallback = { startScore: 501, outRule: "double", format: { kind: "single" } } as const;

  it("keeps valid settings and backfills broken ones", () => {
    expect(
      normalizeMatchSettings(
        { startScore: 301, outRule: "master", format: { kind: "legs", legsToWin: 3 } },
        fallback,
      ),
    ).toEqual({ startScore: 301, outRule: "master", format: { kind: "legs", legsToWin: 3 } });
    expect(normalizeMatchSettings({ startScore: -5, outRule: "triple" }, fallback)).toEqual(fallback);
    expect(normalizeMatchSettings(null, fallback)).toBe(fallback);
  });
});
