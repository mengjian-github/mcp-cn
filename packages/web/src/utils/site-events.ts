"use client";

import { siteConfig } from '@/lib/site-config';
import {
  isSiteEventPath,
  normalizeSiteEvent,
  permitsMeasurement,
  type SiteEventName,
  type SiteEventProps,
} from '@/lib/shipsite-events';

// Document-lifetime state only. Aggregate measurement never uses browser storage.
let currentPath: string | undefined;
let initialPage = true;
let pageReported = false;
let attempted = false;

export function canMeasure(): boolean {
  if (process.env.NEXT_PUBLIC_BUILD_ENV !== 'production' || typeof window === 'undefined') return false;
  if (siteConfig.runtimePrivacy.analytics !== 'aggregate') return false;
  if (!permitsMeasurement(window.__shipsiteAnalyticsConsent) ||
      !permitsMeasurement(window.__shipsiteConsent)) return false;
  const dnt = [navigator.doNotTrack, navigator.msDoNotTrack, window.doNotTrack];
  return !navigator.globalPrivacyControl && !dnt.some(value => value === '1' || value === 'yes');
}

export function eventPath(pathname: string): string {
  // The dynamic segment may be an opaque identifier rather than a public slug.
  if (pathname.startsWith('/server/')) return '/server/[id]';
  return isSiteEventPath(pathname) ? pathname : '/';
}

function entranceProps(): SiteEventProps {
  const navigation = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (navigation?.type === 'reload' || navigation?.type === 'back_forward') return {};

  const props: SiteEventProps = { entrance: true };
  if (document.referrer) {
    try {
      const referrer = new URL(document.referrer);
      if (!['http:', 'https:'].includes(referrer.protocol) || referrer.hostname === window.location.hostname) return {};
      props.referrer = referrer.hostname;
    } catch {
      return {};
    }
  }

  // The shared contract validates short campaign tags and placement-only content.
  const query = new URLSearchParams(window.location.search);
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) {
    const value = query.get(key);
    if (value) props[key] = value;
  }
  return props;
}

export function track(
  name: SiteEventName,
  props: Record<string, unknown> = {},
  pathname?: string,
): void {
  if (!canMeasure()) return;
  const probe = navigator.webdriver || window.__shipsiteProbe === true || window.__shipsiteProbe === 1;
  const event = normalizeSiteEvent({
    name,
    path: eventPath(pathname ?? window.location.pathname),
    props: probe ? { ...props, probe: 1 } : props,
    sid: '',
  }, window.location.hostname);
  if (!event) return;

  (window.__shipsiteEvents = window.__shipsiteEvents || []).push({
    name: event.name, path: event.path, at: new Date().toISOString(),
  });

  // Keep the Worker independent of third-party script availability and blockers.
  try {
    void fetch('/api/_site/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      referrerPolicy: 'origin',
      keepalive: true,
      body: JSON.stringify(event),
    }).catch(() => undefined);
  } catch {
    // Measurement failures must not affect the visitor's action.
  }

  try {
    if (name === 'page_view') window.gtag?.('set', { page_location: event.path, page_referrer: '' });
    window.gtag?.('event', name, event.props);
  } catch { /* Vendor unavailable. */ }
  try {
    window.plausible?.(name, { props: event.props });
  } catch { /* Vendor unavailable. */ }
  try {
    window.clarity?.('event', name);
    window.clarity?.('set', 'funnel_step', name);
  } catch { /* Vendor unavailable. */ }
}

export function reportPageView(pathname: string): void {
  if (pathname !== currentPath) {
    initialPage = currentPath === undefined;
    currentPath = pathname;
    pageReported = false;
    attempted = false;
  }
  if (pageReported || !canMeasure()) return;
  pageReported = true;
  track('page_view', initialPage ? entranceProps() : {}, pathname);
}

type Operation = 'configure' | 'cursor_handoff';
type Failure = 'invalid_config' | 'missing_server' | 'config_failed' | 'handoff_failed';

// A successful handoff means the browser dispatched the generated configuration,
// not that a separate desktop application confirmed an installation.
export function startTask(operation: Operation): (reason?: Failure) => void {
  if (!canMeasure()) return () => undefined;
  const path = window.location.pathname;
  const props = { capability: 'mcp', operation };
  track('task_start', attempted ? { ...props, retry: true } : props, path);
  attempted = true;
  let finished = false;
  return (reason) => {
    if (finished) return;
    finished = true;
    if (reason) track('task_error', { ...props, reason }, path);
    else track('task_complete', props, path);
  };
}
