import { formatEur, formatEurPrecise } from "@/lib/format";
import { MASKED_AMOUNT } from "../constants";
import { usePrivacy } from "./usePrivacy";

type MoneyFormat = {
  formatEur: (value: number) => string;
  formatEurPrecise: (value: number) => string;
};

const maskAmount = (): string => MASKED_AMOUNT;

const VISIBLE_FORMAT: MoneyFormat = { formatEur, formatEurPrecise };
const MASKED_FORMAT: MoneyFormat = {
  formatEur: maskAmount,
  formatEurPrecise: maskAmount,
};

/** Euro formatters that print a mask instead of the figure while privacy mode is on. */
export function useMoneyFormat(): MoneyFormat {
  const { isPrivate } = usePrivacy();
  return isPrivate ? MASKED_FORMAT : VISIBLE_FORMAT;
}
