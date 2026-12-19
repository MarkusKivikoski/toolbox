import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { normalizeMatchSettings, type MatchSettings } from "@/lib/dartsGame";
import { DEFAULT_MATCH_SETTINGS, ROSTER_STORAGE_KEY, SETTINGS_STORAGE_KEY } from "../constants";

const EMPTY_ROSTER: string[] = [];

const normalizeStoredRoster = (stored: unknown): string[] =>
  Array.isArray(stored)
    ? stored.filter((name): name is string => typeof name === "string")
    : EMPTY_ROSTER;

const normalizeStoredSettings = (stored: unknown): MatchSettings =>
  normalizeMatchSettings(stored, DEFAULT_MATCH_SETTINGS);

/** The saved player roster and the last-used match settings. */
export function usePersistedDartsSetup() {
  const { value: roster, setValue: setRoster } = useLocalStorageState({
    storageKey: ROSTER_STORAGE_KEY,
    defaultValue: EMPTY_ROSTER,
    normalize: normalizeStoredRoster,
  });
  const { value: settings, setValue: setSettings } = useLocalStorageState({
    storageKey: SETTINGS_STORAGE_KEY,
    defaultValue: DEFAULT_MATCH_SETTINGS,
    normalize: normalizeStoredSettings,
  });

  function addPlayer(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    setRoster((current) =>
      current.some((existing) => existing.toLowerCase() === trimmed.toLowerCase())
        ? current
        : [...current, trimmed],
    );
  }

  function removePlayer(name: string) {
    setRoster((current) => current.filter((existing) => existing !== name));
  }

  function saveSettings({ startScore, outRule, format }: MatchSettings) {
    setSettings({ startScore, outRule, format });
  }

  return { roster, settings, addPlayer, removePlayer, saveSettings };
}
