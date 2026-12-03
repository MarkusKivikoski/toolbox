import { createContext } from "react";

export type PrivacyValue = {
  /** While true, money amounts are replaced by a mask. */
  isPrivate: boolean;
  setIsPrivate: (isPrivate: boolean) => void;
};

/** `null` outside a `PrivacyProvider`; read it through `usePrivacy`. */
export const PrivacyContext = createContext<PrivacyValue | null>(null);
