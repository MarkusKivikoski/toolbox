import { COPY } from "../copy";
import { PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS, UNDO_BUTTON_CLASS } from "../constants";

type Action = { label: string; onClick: () => void };

/** The two big buttons shown once the match is decided, plus undo. */
export default function MatchActions({
  primary,
  secondary,
  canUndo,
  onUndo,
}: {
  primary: Action;
  secondary: Action;
  canUndo: boolean;
  onUndo: () => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <button type="button" onClick={primary.onClick} className={PRIMARY_BUTTON_CLASS}>
          {primary.label}
        </button>
        <button type="button" onClick={secondary.onClick} className={SECONDARY_BUTTON_CLASS}>
          {secondary.label}
        </button>
      </div>
      {canUndo && (
        <button type="button" onClick={onUndo} className={UNDO_BUTTON_CLASS}>
          {COPY.undo}
        </button>
      )}
    </div>
  );
}
