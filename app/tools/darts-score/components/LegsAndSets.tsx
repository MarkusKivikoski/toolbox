import type { MatchFormat } from "@/lib/darts";
import type { GamePlayer } from "@/lib/dartsGame";
import { COPY } from "../copy";

/** "Sets 1 · Legs 2" — only the counters the match format actually uses. */
export default function LegsAndSets({
  format,
  player,
}: {
  format: MatchFormat;
  player: GamePlayer;
}) {
  if (format.kind === "single") return null;
  return (
    <span className="flex shrink-0 items-center gap-2 text-xs text-zinc-500">
      {format.kind === "sets" && (
        <span>
          {COPY.sets}{" "}
          <span className="font-semibold tabular-nums text-zinc-700 dark:text-zinc-300">
            {player.sets}
          </span>
        </span>
      )}
      <span>
        {COPY.legs}{" "}
        <span className="font-semibold tabular-nums text-zinc-700 dark:text-zinc-300">
          {player.legs}
        </span>
      </span>
    </span>
  );
}
