"use client";

import { useEffect, useState } from "react";

/**
 * `false` during server rendering and the first client paint, `true` after the
 * component has mounted. Used to keep time-dependent labels ("saved 2 minutes
 * ago", countdowns) out of the server HTML so hydration never mismatches.
 */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
