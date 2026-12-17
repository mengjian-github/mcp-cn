"use client";

import { track } from "@/lib/site-events";

// Keep the existing call sites on the same production-only reporting path.
export const trackEvent = (event: string, params?: Record<string, unknown>) => {
  if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
  track(event, params);
};
