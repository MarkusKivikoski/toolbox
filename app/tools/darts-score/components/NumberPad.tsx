"use client";

import { useState } from "react";
import {
  BULL_VALUE,
  HIGHEST_NUMBER,
  MISS_VALUE,
  type Dart,
  type Multiplier,
} from "@/lib/darts";
import { COPY } from "../copy";
import { PAD_KEY_CLASS, PAD_NUMBER_KEY_CLASS } from "../constants";
import { triggerHaptic } from "../utils";

const NUMBERS = Array.from({ length: HIGHEST_NUMBER }, (_, index) => index + 1);

const MULTIPLIER_PREFIX: Record<Multiplier, string> = { 1: "", 2: "D", 3: "T" };

const MULTIPLIER_TOGGLES: { multiplier: Multiplier; label: string }[] = [
  { multiplier: 2, label: COPY.double },
  { multiplier: 3, label: COPY.triple },
];

const TOGGLE_ACTIVE_CLASS = "border-violet-600 bg-violet-600 text-white";
const TOGGLE_IDLE_CLASS =
  "border-zinc-300 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800";

/**
 * 1–20 in four rows, then Double · Triple · Bull · Miss · Undo along the
 * bottom so the multiplier keys sit right under the thumb.
 */
export default function NumberPad({
  onDart,
  onUndo,
  canUndo,
}: {
  onDart: (dart: Dart) => void;
  onUndo: () => void;
  canUndo: boolean;
}) {
  const [multiplier, setMultiplier] = useState<Multiplier>(1);

  function throwAndReset(dart: Dart) {
    onDart(dart);
    setMultiplier(1); // every dart starts out as a single
  }

  function handleToggle(target: Multiplier) {
    triggerHaptic("toggle");
    setMultiplier((current) => (current === target ? 1 : target));
  }

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900 sm:p-3">
      <div className="grid grid-cols-5 gap-1.5">
        {NUMBERS.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => throwAndReset({ value, multiplier })}
            className={`${PAD_KEY_CLASS} ${PAD_NUMBER_KEY_CLASS}`}
          >
            {MULTIPLIER_PREFIX[multiplier]}
            {value}
          </button>
        ))}

        {MULTIPLIER_TOGGLES.map((toggle) => (
          <button
            key={toggle.multiplier}
            type="button"
            aria-pressed={multiplier === toggle.multiplier}
            onClick={() => handleToggle(toggle.multiplier)}
            className={`${PAD_KEY_CLASS} text-sm ${
              multiplier === toggle.multiplier ? TOGGLE_ACTIVE_CLASS : TOGGLE_IDLE_CLASS
            }`}
          >
            {toggle.label}
          </button>
        ))}
        <button
          type="button"
          disabled={multiplier === 3}
          onClick={() => throwAndReset({ value: BULL_VALUE, multiplier: multiplier === 2 ? 2 : 1 })}
          className={`${PAD_KEY_CLASS} ${PAD_NUMBER_KEY_CLASS} text-sm disabled:opacity-30`}
        >
          {multiplier === 2 ? COPY.bullseye : COPY.outerBull}
        </button>
        <button
          type="button"
          onClick={() => throwAndReset({ value: MISS_VALUE, multiplier: 1 })}
          className={`${PAD_KEY_CLASS} ${PAD_NUMBER_KEY_CLASS} text-sm`}
        >
          {COPY.miss}
        </button>
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className={`${PAD_KEY_CLASS} border-amber-300 bg-amber-50 text-sm text-amber-700 hover:bg-amber-100 disabled:opacity-30 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300`}
        >
          {COPY.undo}
        </button>
      </div>
    </div>
  );
}
