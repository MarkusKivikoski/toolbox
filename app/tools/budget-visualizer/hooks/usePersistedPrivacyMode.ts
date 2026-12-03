import { useLocalStorageState } from "@/hooks/useLocalStorageState";

const STORAGE_KEY = "toolbox.budget-visualizer.privacy.v1";
const DEFAULT_IS_PRIVATE = false;

const normalizeIsPrivate = (stored: unknown): boolean => stored === true;

/** Whether privacy mode is on, remembered across visits in `localStorage`. */
export function usePersistedPrivacyMode() {
  const { value: isPrivate, setValue: setIsPrivate } = useLocalStorageState({
    storageKey: STORAGE_KEY,
    defaultValue: DEFAULT_IS_PRIVATE,
    normalize: normalizeIsPrivate,
  });
  return { isPrivate, setIsPrivate };
}
