"use client";

import { useEffect } from "react";

export const trackEvent = (event: string, params?: Record<string, unknown>) => {
  if (typeof window === "undefined") return;

  try {
    window.Tea?.event(event, params);
  } catch (error) {
    console.error("trackEvent error", error);
  }
};

// Static production analytics ids (Shipsite-managed). Loaded directly,
// independent of any settings API, database or runtime configuration.
const analyticsTags = {
  ga4: "G-TLYNFWH2CH",
  clarity: "ztz3stsrpb",
  cloudflare: "523c483422f143688cd6dcf61d221335",
  gtm: "GTM-WHMBHH4D",
  plausible: {
    src: "https://plausible.shipsolo.io/js/script.js",
    domain: "mcp-cn.com",
  },
} as const;

function isProduction(): boolean {
  if (typeof window === "undefined") return false;
  return window.location.hostname === "mcp-cn.com";
}

function measurementBlocked(): boolean {
  if (typeof navigator === "undefined") return true;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (nav.doNotTrack === "1" || nav.globalPrivacyControl === true) return true;
  try {
    if (window.localStorage.getItem("shipsite:analytics-consent") === "false") return true;
  } catch {
    /* storage unavailable: aggregate mode still allowed */
  }
  return false;
}

function injectScript(src: string, attrs: Record<string, string>) {
  const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
  if (existing) return existing;
  const script = document.createElement("script");
  script.src = src;
  script.defer = true;
  Object.entries(attrs).forEach(([k, v]) => script.setAttribute(k, v));
  document.head.appendChild(script);
  return script;
}

// Idempotent: loads each missing vendor exactly once, never duplicates GA4.
function loadVendors() {
  const w = window as unknown as Record<string, unknown>;

  // Plausible
  if (!w.plausible) {
    injectScript(analyticsTags.plausible.src, {
      "data-domain": analyticsTags.plausible.domain,
    });
  }

  // Microsoft Clarity
  if (!(w.clarity as { q?: unknown[] } | undefined)?.q) {
    injectScript("https://www.clarity.ms/tag/" + analyticsTags.clarity, {});
  }

  // Google Tag Manager (does not touch an existing GA4 gtag initialization)
  const dataLayer = (w.dataLayer as unknown[] | undefined) ?? [];
  const gtmAlreadyLoaded = dataLayer.some(
    (entry) =>
      typeof entry === "object" &&
      entry !== null &&
      (entry as Record<string, unknown>).event === "gtm.js"
  );
  if (!w.google_tag_manager && !gtmAlreadyLoaded) {
    injectScript(
      "https://www.googletagmanager.com/gtm.js?id=" + analyticsTags.gtm,
      {}
    );
    w.dataLayer = dataLayer;
    dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  }

  // Cloudflare Web Analytics beacon
  if (!w._cf_beacon_loaded) {
    w._cf_beacon_loaded = true;
    injectScript("https://static.cloudflareinsights.com/beacon.min.js", {
      "data-cf-beacon": JSON.stringify({ token: analyticsTags.cloudflare }),
    });
  }
}

type SiteEvent = {
  name: string;
  path: string;
  props?: Record<string, unknown>;
  at?: string;
};

declare global {
  interface Window {
    __shipsiteEvents?: SiteEvent[];
    __shipsiteAnalyticsLoaded?: boolean;
  }
}

// Shared site_events helper: one place reports page_view and key events.
// 1) in-memory buffer (preview + production); 2) loaded vendors (production);
// 3) POST to the site's own Worker /api/_site/events (preview + production).
// Aggregate mode: no sid, nothing persisted in the browser.
export const track = (name: string, props?: Record<string, unknown>) => {
  if (typeof window === "undefined") return;
  const path = window.location.pathname;
  const event: SiteEvent = {
    name,
    path,
    props,
    at: new Date().toISOString(),
  };

  try {
    window.__shipsiteEvents = window.__shipsiteEvents ?? [];
    window.__shipsiteEvents.push(event);
  } catch {
    /* ignore */
  }

  if (!isProduction() || measurementBlocked()) return;

  const w = window as unknown as {
    gtag?: (...args: unknown[]) => void;
    plausible?: (n: string, o?: { props?: Record<string, unknown> }) => void;
    clarity?: (...args: unknown[]) => void;
  };
  try {
    w.gtag?.("event", name, props);
  } catch {
    /* ignore */
  }
  try {
    w.plausible?.(name, { props });
  } catch {
    /* ignore */
  }
  try {
    w.clarity?.("event", name);
    w.clarity?.("set", "funnel_step", name);
  } catch {
    /* ignore */
  }

  try {
    const body = JSON.stringify({ name, path, props: props ?? {}, sid: "" });
    if (navigator.sendBeacon) {
      navigator.sendBeacon(
        "/api/_site/events",
        new Blob([body], { type: "application/json" })
      );
    } else {
      fetch("/api/_site/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => undefined);
    }
  } catch {
    /* ignore */
  }
};

// Consent control hook: an existing control dispatches
// CustomEvent('shipsite:analytics-consent', { detail: true|false }) on window.
function bindConsent() {
  window.addEventListener("shipsite:analytics-consent", ((e: CustomEvent<boolean>) => {
    try {
      window.localStorage.setItem(
        "shipsite:analytics-consent",
        e.detail ? "true" : "false"
      );
    } catch {
      /* ignore */
    }
  }) as EventListener);
}

// Mount once per page load; production-only vendor loading.
export function AnalyticsScripts() {
  useEffect(() => {
    if (!isProduction() || window.__shipsiteAnalyticsLoaded) return;
    window.__shipsiteAnalyticsLoaded = true;
    bindConsent();
    if (measurementBlocked()) return;
    loadVendors();
    track("page_view", { path: window.location.pathname });
  }, []);
  return null;
}
