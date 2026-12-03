import { useState, type FocusEvent } from "react";
import { MASKED_INPUT_VALUE } from "../constants";
import { usePrivacy } from "../hooks/usePrivacy";

type Props = {
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
};

/**
 * A boxed euro input. While privacy mode is on, a filled amount shows as a
 * mask until the field is focused, so it can still be edited.
 */
export default function AmountInput({ value, onChange, ariaLabel }: Props) {
  const { isPrivate } = usePrivacy();
  const [isFocused, setIsFocused] = useState(false);
  const isMasked = isPrivate && !isFocused && value !== "";

  const handleFocus = (event: FocusEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    setIsFocused(true);
    // The click placed the caret within the mask; once the real amount shows,
    // put it at the end so typing doesn't land in the middle of the number.
    if (isMasked) {
      requestAnimationFrame(() =>
        input.setSelectionRange(input.value.length, input.value.length),
      );
    }
  };

  return (
    <div className="flex items-center rounded-xl border border-zinc-300 bg-white px-2.5 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-950">
      <span className="text-sm font-semibold text-zinc-400">€</span>
      <input
        type="text"
        inputMode="decimal"
        value={isMasked ? MASKED_INPUT_VALUE : value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={handleFocus}
        onBlur={() => setIsFocused(false)}
        placeholder="0"
        aria-label={ariaLabel}
        className="w-full min-w-0 bg-transparent py-2.5 pl-1 text-base font-semibold tabular-nums outline-none placeholder:text-zinc-300 dark:placeholder:text-zinc-600 sm:text-sm"
      />
    </div>
  );
}
