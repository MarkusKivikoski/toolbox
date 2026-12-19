import { isAcceptingDarts, type GameState } from "@/lib/dartsGame";
import { useScrollIntoViewOnChange } from "../hooks/useScrollIntoViewOnChange";
import ActivePlayerCard from "./ActivePlayerCard";
import PlayerRow from "./PlayerRow";

/**
 * Every player in throwing order: the thrower expanded, everyone else on one
 * line. Whenever the turn moves on — or the card grows mid-turn, e.g. when a
 * checkout appears — the thrower's card scrolls into view above the pinned
 * keypad (`scrollMarginBottom` keeps it clear of it).
 */
export default function PlayerList({
  game,
  scrollMarginBottom,
}: {
  game: GameState;
  scrollMarginBottom: number;
}) {
  const activeCardRef = useScrollIntoViewOnChange<HTMLDivElement>(
    `${game.currentPlayer}/${game.turns.length}/${game.currentDarts.length}/${scrollMarginBottom}`,
  );
  const isThrowing = isAcceptingDarts(game);

  return (
    <div className="space-y-2">
      {game.players.map((player, playerIndex) =>
        isThrowing && playerIndex === game.currentPlayer ? (
          <ActivePlayerCard
            key={player.name}
            ref={activeCardRef}
            game={game}
            scrollMarginBottom={scrollMarginBottom}
          />
        ) : (
          <PlayerRow key={player.name} game={game} playerIndex={playerIndex} />
        ),
      )}
    </div>
  );
}
