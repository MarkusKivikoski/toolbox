import { memo } from "react";
import AmountInput from "./AmountInput";

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
};

/** A small labelled euro input, used for the savings balance, target and pace. */
function EuroField({ label, value, onChange, ariaLabel }: Props) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-zinc-500">
        {label}
      </span>
      <AmountInput value={value} onChange={onChange} ariaLabel={ariaLabel} />
    </label>
  );
}

export default memo(EuroField);
