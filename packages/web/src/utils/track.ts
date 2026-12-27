"use client";

type EventProps = Record<string, unknown>;

const EVENT_NAME_RE = /^[a-z][a-z0-9_]{1,39}$/;

declare global {
  interface Window {
    __shipsiteEvents?: Array<{ name: string; path: string; at: string }>;
    gtag?: (...args: unknown[]) => void;
    plausible?: (name: string, options?: { props?: EventProps }) => void;
    clarity?: (action: string, key?: string, value?: string) => void;
  }
}

export const trackEvent = (event: string, params?: Record<string, unknown>) => {
  if (typeof window === "undefined") return;

  try {
    window.Tea?.event(event, params);
  } catch (error) {
    console.error("trackEvent error", error);
  }
};

/**
 * Shared site_events helper: reports a plan event once, three ways:
 * 1. window.__shipsiteEvents (preview and production)
 * 2. every loaded analytics vendor: gtag, plausible, clarity (production)
 * 3. POST /api/_site/events to the site's own backend (preview and production)
 */
export const track = (name: string, props: EventProps = {}) => {
  if (typeof window === "undefined") return;
  if (!EVENT_NAME_RE.test(name)) return;

  const path = window.location.pathname;
  const entry = { name, path, at: new Date().toISOString() };

  try {
    (window.__shipsiteEvents = window.__shipsiteEvents || []).push(entry);
  } catch {}

  try {
    window.gtag?.("event", name, props);
  } catch {}
  try {
    window.plausible?.(name, { props });
  } catch {}
  try {
    window.clarity?.("event", name);
    window.clarity?.("set", "funnel_step", name);
  } catch {}

  try {
    const body = JSON.stringify({ name, path, props, sid: "" });
    const blob = new Blob([body], { type: "application/json" });
    if (typeof navigator.sendBeacon === "function" && navigator.sendBeacon("/api/_site/events", blob)) {
      return;
    }
    fetch("/api/_site/events", {
      method: "POST",
      body,
      keepalive: true,
      headers: { "Content-Type": "application/json" },
    });
  } catch {}
};
