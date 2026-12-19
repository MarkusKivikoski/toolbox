import { lastTurnInLeg, type GameState } from "@/lib/dartsGame";
import { COPY } from "../copy";
import { MEDALS } from "../constants";
import { ordinal } from "../utils";
import LegsAndSets from "./LegsAndSets";

const CHAMPION_ROW_CLASS =
  "border-emerald-500 bg-emerald-50 dark:border-emerald-600 dark:bg-emerald-950/40";
const FINISHED_ROW_CLASS =
  "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-800/40";
const WAITING_ROW_CLASS = "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900";

/** One compact line for everyone who isn't throwing right now. */
export default function PlayerRow({ game, playerIndex }: { game: GameState; playerIndex: number }) {
  const player = game.players[playerIndex];
  const place = game.finishOrder.indexOf(playerIndex); // 0-based, -1 if still playing
  const hasFinished = place >= 0;
  const lastTurn = hasFinished ? undefined : lastTurnInLeg(game, playerIndex);
  const rowClass =
    place === 0 ? CHAMPION_ROW_CLASS : hasFinished ? FINISHED_ROW_CLASS : WAITING_ROW_CLASS;

  return (
    <div className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 ${rowClass}`}>
      {hasFinished && (
        <span className="shrink-0 text-sm font-semibold text-zinc-500">
          {MEDALS[place] ?? ordinal(place + 1)}
        </span>
      )}
      <span className="min-w-0 flex-1 truncate font-semibold">{player.name}</span>
      {lastTurn && (
        <span className="shrink-0 text-xs tabular-nums text-zinc-400">
          {lastTurn.isBust ? COPY.bust : `${COPY.last} ${lastTurn.scored}`}
        </span>
      )}
      <LegsAndSets format={game.format} player={player} />
      <span className="w-16 shrink-0 text-right text-2xl font-bold tabular-nums tracking-tight">
        {player.remaining}
      </span>
    </div>
  );
}
