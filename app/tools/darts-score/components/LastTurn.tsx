import { dartLabel } from "@/lib/darts";
import type { TurnRecord } from "@/lib/dartsGame";
import { COPY } from "../copy";

/** "Last: T20 20 5 (85)" — the player's previous turn this leg. */
export default function LastTurn({ turn }: { turn: TurnRecord }) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
      <span>{COPY.last}:</span>
      {turn.darts.map((dart, dartIndex) => (
        <span
          key={dartIndex}
          className="rounded bg-zinc-100 px-1.5 py-0.5 font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
        >
          {dartLabel(dart)}
        </span>
      ))}
      <span className="font-semibold tabular-nums">
        {turn.isBust ? COPY.bust : `(${turn.scored})`}
      </span>
    </div>
  );
}
