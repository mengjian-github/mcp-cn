// Shared browser/Worker contract. This site measures anonymous aggregate counts.
export const browserEventNames = [
  'page_view', 'task_start', 'task_complete', 'task_error', 'export',
  'tool_job', 'cta_click', 'paywall_shown', 'first_paid_use',
  'review_submitted', 'mcp_installation_click',
] as const;

export type SiteEventName = typeof browserEventNames[number];
export type SiteEventProps = Record<string, string | number | boolean>;
export interface SiteEvent {
  name: SiteEventName;
  path: string;
  props: SiteEventProps;
  sid: '';
}

const namePattern = /^[a-z][a-z0-9_]{1,39}$/;
const tagPattern = /^[a-z0-9][a-z0-9_.-]{0,39}$/i;
const codePattern = /^[a-z][a-z0-9_]{0,31}$/;
const placementPattern = /^(?:placement|plc|pl)_[a-z0-9]{1,32}$/;
const variantPattern = /^[a-z0-9_-]{1,24}:[a-z0-9_-]{1,16}(?:,[a-z0-9_-]{1,24}:[a-z0-9_-]{1,16}){0,2}$/;
const moments = ['wait', 'limit', 'result', 'export', 'return', 'page'];
const installationActions = ['copy', 'connect', 'switch_client', 'switch_platform', 'switch_relation', 'one_click_install'];

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function oneOf(value: unknown, allowed: readonly string[]): value is string {
  return typeof value === 'string' && allowed.includes(value);
}

function shortTag(value: unknown): value is string {
  return typeof value === 'string' && tagPattern.test(value) &&
    !value.includes('..') && !/^[0-9a-f]{16,}$/i.test(value) &&
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function permitsMeasurement(consent: unknown): boolean {
  return consent === undefined || consent === true || consent === 1 ||
    oneOf(consent, ['1', 'true', 'granted', 'accepted', 'aggregate']);
}

export function isSiteEventName(name: unknown): name is SiteEventName {
  // Payment and checkout events are server-only, never accepted from a browser.
  return typeof name === 'string' && namePattern.test(name) &&
    (browserEventNames as readonly string[]).includes(name);
}

export function isSiteEventPath(path: unknown): path is string {
  if (typeof path !== 'string' || path.length > 160) return false;
  if (path === '/' || path === '/server/[id]') return true;
  if (!/^\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+){0,3}\/?$/.test(path)) return false;
  // No URLs, encoded values, search terms, account paths or opaque visitor IDs.
  if (/^\/(?:api|_next|account|profile|user|users|auth|search)\//i.test(path)) return false;
  return path.split('/').every(part => part.length <= 64 &&
    !/^[a-f0-9]{16,}$/i.test(part) && !/^\d{9,}$/.test(part) &&
    !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(part));
}

function externalHost(value: unknown, siteHost: string): string | undefined {
  if (typeof value !== 'string' || value.length > 120) return undefined;
  const host = value.toLowerCase();
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(host)) return undefined;
  if (host === siteHost.toLowerCase() || host === 'mcp-cn.com' || host.endsWith('.mcp-cn.com')) return undefined;
  return host;
}

function entranceProps(input: Record<string, unknown>, siteHost: string, props: SiteEventProps): void {
  if (input.entrance !== true) return;
  const referrer = externalHost(input.referrer, siteHost);
  if (input.referrer !== undefined && input.referrer !== '' && !referrer) return;
  props.entrance = true;
  if (referrer) props.referrer = referrer;
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign']) {
    const value = input[key];
    if (shortTag(value)) props[key] = value;
  }
  if (typeof input.utm_content === 'string' && placementPattern.test(input.utm_content)) {
    props.utm_content = input.utm_content;
  }
}

export function normalizeSiteEvent(value: unknown, siteHost = 'mcp-cn.com'): SiteEvent | null {
  if (!record(value) || !isSiteEventName(value.name) || !isSiteEventPath(value.path)) return null;
  if (value.sid !== undefined && value.sid !== '') return null;
  if (!permitsMeasurement(value.consent) || !permitsMeasurement(value.analyticsConsent)) return null;
  if (value.dnt === true || value.dnt === 1 || value.dnt === '1' ||
      value.gpc === true || value.gpc === 1 || value.gpc === '1') return null;
  const input = value.props === undefined ? {} : value.props;
  if (!record(input) || !permitsMeasurement(input.consent) || !permitsMeasurement(input.analyticsConsent)) return null;
  if (input.dnt === true || input.dnt === 1 || input.dnt === '1' ||
      input.gpc === true || input.gpc === 1 || input.gpc === '1') return null;

  // Construct a fresh object: never copy arbitrary browser fields, sid, attempt_id or ref.
  const props: SiteEventProps = {};
  const name = value.name;
  if (input.probe === 1 || input.probe === true || input.probe === '1' || input.webdriver === true) {
    props.probe = 1;
  }
  if (name === 'page_view') entranceProps(input, siteHost, props);
  if (name === 'task_start' && input.retry === true) props.retry = true;
  if (name === 'task_error' || (name === 'tool_job' && input.outcome === 'error')) {
    if (typeof input.reason !== 'string' || !codePattern.test(input.reason)) return null;
    props.reason = input.reason;
  }
  if (name === 'task_start' || name === 'task_complete' || name === 'task_error' || name === 'export') {
    for (const key of ['capability', 'operation', 'format']) {
      const field = input[key];
      if (typeof field === 'string' && codePattern.test(field)) props[key] = field;
    }
  }
  if (name === 'mcp_installation_click') {
    if (!oneOf(input.click_name, installationActions)) return null;
    props.click_name = input.click_name;
    if (oneOf(input.relation, ['npm', 'json'])) props.relation = input.relation;
  }
  if (name === 'cta_click' || name === 'paywall_shown') {
    if (oneOf(input.moment, moments)) props.moment = input.moment;
    if (shortTag(input.offer_id)) props.offer_id = input.offer_id;
    if (typeof input.variant === 'string' && input.variant.length <= 80 && variantPattern.test(input.variant)) {
      props.variant = input.variant;
    }
    if (name === 'paywall_shown') {
      if (oneOf(input.reason, ['limit', 'quality', 'wait', 'over_limit', 'over_duration', 'over_size'])) props.reason = input.reason;
      if (oneOf(input.where, ['processing', 'result', 'export', 'pricing'])) props.where = input.where;
    }
  }
  if (name === 'first_paid_use') {
    if (!shortTag(input.plan_id)) return null;
    props.plan_id = input.plan_id;
  }
  if (name === 'tool_job') {
    if (!oneOf(input.outcome, ['ok', 'error', 'stopped']) ||
        !oneOf(input.next, ['play', 'download', 'adjust', 'retry', 'another', 'leave'])) return null;
    props.outcome = input.outcome;
    props.next = input.next;
    if (oneOf(input.lane, ['device', 'cloud'])) props.lane = input.lane;
    if (typeof input.fmt === 'string' && /^[a-z0-9]{1,8}(?:\+[a-z0-9]{1,8}){0,3}$/.test(input.fmt)) props.fmt = input.fmt;
    for (const key of ['ms', 'dur_s', 'kbps']) {
      const field = input[key];
      if (typeof field === 'number' && Number.isFinite(field) && field >= 0 && field <= 86400000) props[key] = field;
    }
  }
  return { name, path: value.path, props, sid: '' };
}
