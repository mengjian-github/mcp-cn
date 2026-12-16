"use client";

import { track } from '@/utils/site-events';

// Compatibility entry point for the existing click handlers. Only the approved
// installation event belongs to the aggregate browser contract.
export const trackEvent = (event: string, params?: Record<string, unknown>) => {
  if (event === 'mcp_installation_click') track(event, params);
};
