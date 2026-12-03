import { PRIVACY_COPY } from "../copy";
import { usePrivacy } from "../hooks/usePrivacy";

/** Eye button that hides (or shows) every money amount in the tool. */
export default function PrivacyToggle() {
  const { isPrivate, setIsPrivate } = usePrivacy();

  return (
    <button
      type="button"
      onClick={() => setIsPrivate(!isPrivate)}
      aria-pressed={isPrivate}
      aria-label={PRIVACY_COPY.toggle}
      title={PRIVACY_COPY.toggle}
      className={`flex w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
        isPrivate
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
          : "bg-zinc-100 text-zinc-500 hover:text-zinc-700 dark:bg-zinc-800 dark:hover:text-zinc-300"
      }`}
    >
      <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden
      >
        <path d="M1.5 10S4.5 4.5 10 4.5 18.5 10 18.5 10 15.5 15.5 10 15.5 1.5 10 1.5 10Z" />
        <circle cx="10" cy="10" r="2.5" />
        {isPrivate && <path d="M3 17 17 3" />}
      </svg>
    </button>
  );
}
