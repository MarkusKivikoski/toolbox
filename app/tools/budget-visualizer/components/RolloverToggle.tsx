import type { RolloverOffer } from "@/lib/budget";
import { MONTH_COPY } from "../copy";
import { useMoneyFormat } from "../hooks/useMoneyFormat";
import { formatMonthLabel } from "../utils";

type Props = {
  offer: RolloverOffer;
  isChecked: boolean;
  /** Whether the month the leftover comes from is still running. */
  isSourceOngoing: boolean;
  onChange: (isChecked: boolean) => void;
};

/** Checkbox offering to add an earlier month's leftover to the shared savings. */
export default function RolloverToggle({ offer, isChecked, isSourceOngoing, onChange }: Props) {
  const { formatEurPrecise } = useMoneyFormat();
  return (
    <div className="mt-4 text-left">
      <label className="flex cursor-pointer select-none items-start gap-2.5">
        <input
          type="checkbox"
          checked={isChecked}
          onChange={(event) => onChange(event.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-zinc-300 accent-emerald-600 dark:border-zinc-600"
        />
        <span className="text-sm text-zinc-700 dark:text-zinc-300">
          {MONTH_COPY.rolloverLabel(
            formatEurPrecise(offer.amount),
            formatMonthLabel(offer.fromMonth),
          )}
        </span>
      </label>
      {isSourceOngoing && (
        <p className="mt-1 pl-6.5 text-xs text-zinc-400">{MONTH_COPY.rolloverOngoingHint}</p>
      )}
    </div>
  );
}
