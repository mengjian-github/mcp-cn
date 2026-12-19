"use client";

import { isPreview } from "@/lib/preview/mode";

export const trackEvent = (event: string, params?: Record<string, unknown>) => {
  if (isPreview || typeof window === "undefined") return;

  try {
    window.Tea?.event(event, params);
  } catch (error) {
    console.error("trackEvent error", error);
  }
};
