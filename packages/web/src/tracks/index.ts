"use client";

import { trackEvent } from "@/utils/track";
import { isPreview } from "@/lib/preview/mode";

export const trackPageClick = (
  event: string,
  params?: Record<string, unknown>,
) => {
  if (isPreview || typeof window === "undefined") return;
  trackEvent(event, params);
};
