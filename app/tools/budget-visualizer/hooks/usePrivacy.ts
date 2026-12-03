import { useContext } from "react";
import { PrivacyContext, type PrivacyValue } from "../privacyContext";

/** The privacy-mode flag and its setter; must be used beneath a `PrivacyProvider`. */
export function usePrivacy(): PrivacyValue {
  const privacy = useContext(PrivacyContext);
  if (privacy === null) {
    throw new Error("usePrivacy must be used within a PrivacyProvider");
  }
  return privacy;
}
