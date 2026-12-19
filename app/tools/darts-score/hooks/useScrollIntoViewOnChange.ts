import { useEffect, useRef, type RefObject } from "react";

/**
 * Scroll the referenced element into view — only as far as needed — whenever
 * `trigger` changes (and once on mount). The element's CSS `scroll-margin`
 * decides how much room to leave for sticky bars around it.
 */
export function useScrollIntoViewOnChange<Element extends HTMLElement>(
  trigger: string,
): RefObject<Element | null> {
  const ref = useRef<Element>(null);

  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [trigger]);

  return ref;
}
