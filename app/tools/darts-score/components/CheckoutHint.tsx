"use client";

import { useMemo } from "react";
import { checkoutLabel, checkoutRoutes, type OutRule } from "@/lib/darts";
import { COPY } from "../copy";
import { CHECKOUT_ROUTE_LIMIT } from "../constants";

/** The best checkout for the darts left, large, with alternatives underneath. */
export default function CheckoutHint({
  remaining,
  dartsLeft,
  outRule,
}: {
  remaining: number;
  dartsLeft: number;
  outRule: OutRule;
}) {
  const routes = useMemo(
    () => checkoutRoutes(remaining, dartsLeft, outRule, CHECKOUT_ROUTE_LIMIT),
    [remaining, dartsLeft, outRule],
  );
  const [bestRoute, ...alternatives] = routes;
  if (!bestRoute) return null;

  return (
    <div className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 dark:bg-emerald-950/40">
      <div className="flex items-baseline gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-emerald-700/80 dark:text-emerald-400/80">
          {COPY.checkout}
        </span>
        <span className="text-xl font-bold tracking-tight text-emerald-700 dark:text-emerald-300">
          {checkoutLabel(bestRoute)}
        </span>
      </div>
      {alternatives.length > 0 && (
        <div className="mt-0.5 text-sm text-emerald-700/80 dark:text-emerald-400/80">
          {COPY.alternativesPrefix} {alternatives.map(checkoutLabel).join(" · ")}
        </div>
      )}
    </div>
  );
}
