import { HAPTIC_PATTERNS, type HapticKind } from "./constants";

/**
 * Buzz the phone where the browser allows it. Android browsers support the
 * Vibration API; iOS Safari doesn't, so this is a silent no-op on iPhones.
 */
export function triggerHaptic(kind: HapticKind): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  navigator.vibrate(HAPTIC_PATTERNS[kind]);
}

const ORDINAL_SUFFIXES = ["th", "st", "nd", "rd"];
const TEEN_START = 11;
const TEEN_END = 13;

/** 1 → "1st", 2 → "2nd", 11 → "11th", 23 → "23rd". */
export function ordinal(position: number): string {
  const lastTwoDigits = position % 100;
  const lastDigit = position % 10;
  const isTeen = lastTwoDigits >= TEEN_START && lastTwoDigits <= TEEN_END;
  const suffix = !isTeen && lastDigit < ORDINAL_SUFFIXES.length ? ORDINAL_SUFFIXES[lastDigit] : "th";
  return `${position}${suffix}`;
}
