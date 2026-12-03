"use client";

import type { ReactNode } from "react";
import { PrivacyContext } from "../privacyContext";
import { usePersistedPrivacyMode } from "../hooks/usePersistedPrivacyMode";

type Props = {
  children: ReactNode;
};

/** Makes the persisted privacy-mode flag available to everything beneath it. */
export default function PrivacyProvider({ children }: Props) {
  const { isPrivate, setIsPrivate } = usePersistedPrivacyMode();
  return (
    <PrivacyContext.Provider value={{ isPrivate, setIsPrivate }}>
      {children}
    </PrivacyContext.Provider>
  );
}
