import type { GameState } from "@/lib/dartsGame";
import { EVENT_TONE_CLASSES, eventMessage, eventTone, idleStatus } from "../copy";

/**
 * One fixed-height line above the keypad: the latest event (bust, leg won, …)
 * or whose throw it is. Fixed height so the keypad never jumps.
 */
export default function StatusStrip({ game }: { game: GameState }) {
  const event = game.lastEvent;
  const tone = event ? eventTone(event) : "neutral";
  const text = event ? eventMessage(event, game.players) : idleStatus(game);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`mb-2 truncate rounded-xl border px-3 py-2 text-sm font-medium ${EVENT_TONE_CLASSES[tone]}`}
    >
      {text}
    </div>
  );
}
