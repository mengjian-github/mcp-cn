import { NextRequest, NextResponse } from "next/server";

/**
 * Shipsite first-party events: POST /api/_site/events
 *
 * The folder is "%5Fsite" (the URL-encoded form of "_site") so the App Router
 * exposes the public segment /api/_site/... instead of treating "_site" as a
 * private folder. The same contract is also served at the edge by the site
 * Worker that owns <domain>/api/*, so the live route answers even when the
 * origin or its settings API is unavailable.
 *
 * Contract (owner-accounts.md, "Events"):
 * - accepts the kit's single {name, path, props, sid}; sid may be "" in aggregate mode
 * - refuses Worker-only names (purchase, refund, paid_task, checkout_*, ...) with 400
 * - stores short allowlisted props only: never raw URLs, query strings or identifiers
 * - x-shipsite-probe: 1 / x-shipsite-qa-visit (automation) persist props.probe = 1
 * - rows: id "evt_" + 16 lowercase hex, name, path, props, occurred_at (server ISO time), sid
 * - table shipsite_events in the D1 binding DB (additive migration, no cleanup triggers)
 * - honors DNT and GPC: nothing is stored for visitors who refuse measurement
 */

export const dynamic = "force-dynamic";

const SERVER_ONLY_EVENTS = new Set([
  "purchase",
  "refund",
  "paid_task",
  "checkout_started",
  "checkout_completed",
  "checkout_error",
  "checkout_expired",
  "payment_failed",
]);

const EVENT_NAME_RE = /^[a-z][a-z0-9_]{1,39}$/;
const SID_RE = /^[0-9a-f]{16}$/;
const PROP_KEY_RE = /^[a-z][a-z0-9_]{0,39}$/;
const SCALAR_STRING_RE = /^[A-Za-z0-9][A-Za-z0-9 .:+\-_]{0,127}$/;
const UTM_KEY_RE = /^utm_(source|medium|campaign|content)$/;
const UTM_VALUE_RE = /^[a-z0-9][a-z0-9_.-]{0,63}$/;
const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/;

// Never stored: visit identifiers, sign-in/session ids, checkout references, secrets.
const DENY_PROP_KEYS = new Set([
  "sid",
  "attempt_id",
  "ref",
  "sfr",
  "email",
  "phone",
  "user_id",
  "userid",
  "uid",
  "username",
  "ip",
  "ip_address",
  "token",
  "secret",
  "password",
  "cookie",
  "session",
  "session_id",
  "order_id",
  "checkout_id",
  "customer_id",
]);

const MAX_BODY_BYTES = 16384;
const MAX_PROPS = 24;
const MAX_PROPS_JSON = 2048;
const RATE_WINDOW_MS = 60000;
const RATE_MAX_PER_WINDOW = 120;

type CleanPropValue = string | number | boolean;
const PROP_DROP = Symbol("shipsite.prop.drop");

type CleanEvent = {
  name: string;
  path: string;
  props: Record<string, CleanPropValue>;
  occurredAt: string;
  sid: string;
};

type ParsedEvent = { ok: true; event: CleanEvent } | { ok: false; error: string };

type D1Statement = { bind(...values: unknown[]): D1Statement; run(): Promise<unknown> };
type D1Database = { prepare(query: string): D1Statement };

function eventHeaders(): Record<string, string> {
  return {
    "Cache-Control": "no-cache, no-store, must-revalidate",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, x-shipsite-probe, x-shipsite-qa-visit",
  };
}

function eventJson(status: number, payload: unknown, extra?: Record<string, string>): NextResponse {
  return NextResponse.json(payload, { status, headers: { ...eventHeaders(), ...(extra ?? {}) } });
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isProbeRequest(request: NextRequest): boolean {
  const probe = request.headers.get("x-shipsite-probe");
  if (probe !== null && probe.trim() !== "" && probe.trim() !== "0") return true;
  const qaVisit = request.headers.get("x-shipsite-qa-visit");
  return qaVisit !== null && qaVisit.trim() !== "";
}

function visitorKey(request: NextRequest): string {
  const qaVisit = request.headers.get("x-shipsite-qa-visit");
  if (qaVisit) return `qa:${qaVisit.slice(0, 64)}`;
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded ? (forwarded.split(",")[0]?.trim() ?? "") : "";
  return `ip:${first || request.headers.get("x-real-ip") || "unknown"}`;
}

const rateBuckets = new Map<string, { start: number; count: number }>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  let bucket = rateBuckets.get(key);
  if (!bucket || now - bucket.start > RATE_WINDOW_MS) {
    bucket = { start: now, count: 0 };
    rateBuckets.set(key, bucket);
  }
  bucket.count += 1;
  if (rateBuckets.size > 5000) {
    for (const [bucketKey, entry] of rateBuckets) {
      if (now - entry.start > RATE_WINDOW_MS) rateBuckets.delete(bucketKey);
    }
  }
  return bucket.count > RATE_MAX_PER_WINDOW;
}

function randomHex(byteLength: number): string {
  const cryptoApi = (
    globalThis as unknown as { crypto?: { getRandomValues?: (array: Uint8Array) => Uint8Array } }
  ).crypto;
  const bytes = new Uint8Array(byteLength);
  if (cryptoApi && typeof cryptoApi.getRandomValues === "function") {
    cryptoApi.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  let hex = "";
  for (const byte of bytes) hex += byte.toString(16).padStart(2, "0");
  return hex;
}

function makeEventId(): string {
  return `evt_${randomHex(8)}`;
}

function sanitizePath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  let path = value.trim();
  // Same-site absolute path only; protocol-relative and absolute URLs are refused.
  if (!path.startsWith("/") || path.startsWith("//")) return null;
  if (path.length > 2048) return null;
  const queryIndex = path.indexOf("?");
  if (queryIndex !== -1) path = path.slice(0, queryIndex); // never store query strings
  const hashIndex = path.indexOf("#");
  if (hashIndex !== -1) path = path.slice(0, hashIndex);
  if (CONTROL_CHARS_RE.test(path)) return null;
  return path || "/";
}

function sanitizeSid(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string" || !SID_RE.test(value)) return null;
  return value;
}

function resolveOccurredAt(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return new Date().toISOString();
  if (typeof value !== "string") return null;
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return null;
  const now = Date.now();
  // Client times far from the server clock are refused.
  if (time > now + 5 * 60000 || time < now - 24 * 60 * 60000) return null;
  return new Date(time).toISOString();
}

function cleanPropValue(key: string, value: unknown): CleanPropValue | typeof PROP_DROP {
  if (key === "probe") return value ? 1 : PROP_DROP;
  if (UTM_KEY_RE.test(key)) {
    if (typeof value !== "string") return PROP_DROP;
    const trimmed = value.trim();
    return UTM_VALUE_RE.test(trimmed) ? trimmed : PROP_DROP;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) && Math.abs(value) <= 1e15 ? value : PROP_DROP;
  }
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > 128) return PROP_DROP;
    // Allowlist of short plain scalars: URLs, emails, query strings and typed
    // text (containing /, @, ?, &, = or control characters) never match.
    return SCALAR_STRING_RE.test(trimmed) ? trimmed : PROP_DROP;
  }
  return PROP_DROP; // null, arrays and nested objects are never stored
}

function sanitizeProps(input: unknown): Record<string, CleanPropValue> | null {
  if (input === undefined || input === null) return {};
  if (!isPlainObject(input)) return null;
  const out: Record<string, CleanPropValue> = {};
  let kept = 0;
  for (const [key, value] of Object.entries(input)) {
    if (kept >= MAX_PROPS) break;
    if (!PROP_KEY_RE.test(key) || DENY_PROP_KEYS.has(key)) continue;
    if (key.startsWith("utm_") && !UTM_KEY_RE.test(key)) continue; // only the four allowlisted utm keys
    const clean = cleanPropValue(key, value);
    if (clean === PROP_DROP) continue;
    out[key] = clean;
    kept += 1;
  }
  while (JSON.stringify(out).length > MAX_PROPS_JSON) {
    const keys = Object.keys(out);
    const lastKey = keys[keys.length - 1];
    if (!lastKey) break;
    delete out[lastKey];
  }
  return out;
}

function parseEvent(body: unknown): ParsedEvent {
  if (!isPlainObject(body)) return { ok: false, error: "invalid_body" };
  const name = body.name;
  if (typeof name !== "string" || !EVENT_NAME_RE.test(name)) return { ok: false, error: "invalid_name" };
  if (SERVER_ONLY_EVENTS.has(name)) return { ok: false, error: "server_only_event" };
  const path = sanitizePath(body.path);
  if (path === null) return { ok: false, error: "invalid_path" };
  const sid = sanitizeSid(body.sid);
  if (sid === null) return { ok: false, error: "invalid_sid" };
  const occurredAt = resolveOccurredAt(body.occurred_at !== undefined ? body.occurred_at : body.at);
  if (occurredAt === null) return { ok: false, error: "invalid_occurred_at" };
  const props = sanitizeProps(body.props);
  if (props === null) return { ok: false, error: "invalid_props" };
  return { ok: true, event: { name, path, props, occurredAt, sid } };
}

async function resolveEventDB(): Promise<D1Database | null> {
  // Worker-backed Next runtimes expose the Cloudflare env through their adapter.
  // The specifiers resolve at runtime only, so plain Node builds without these
  // packages simply skip them (the edge Worker that owns /api/* stores instead).
  const adapters: Array<{
    specifier: string;
    load: (mod: unknown) => Promise<D1Database | null> | D1Database | null;
  }> = [
    {
      specifier: "@opennextjs/cloudflare",
      load: async (mod) => {
        const getCloudflareContext = (
          mod as { getCloudflareContext?: () => Promise<{ env?: { DB?: D1Database } }> }
        ).getCloudflareContext;
        if (typeof getCloudflareContext !== "function") return null;
        const context = await getCloudflareContext();
        return context?.env?.DB ?? null;
      },
    },
    {
      specifier: "@cloudflare/next-on-pages",
      load: (mod) => {
        const getRequestContext = (
          mod as { getRequestContext?: () => { env?: { DB?: D1Database } } }
        ).getRequestContext;
        if (typeof getRequestContext !== "function") return null;
        const context = getRequestContext();
        return context?.env?.DB ?? null;
      },
    },
  ];
  for (const adapter of adapters) {
    try {
      const mod = await import(adapter.specifier);
      const db = await adapter.load(mod);
      if (db && typeof db.prepare === "function") return db;
    } catch {
      // Adapter not available in this runtime.
    }
  }
  return null;
}

export async function OPTIONS(): Promise<NextResponse> {
  return new NextResponse(null, { status: 204, headers: eventHeaders() });
}

export async function GET(): Promise<NextResponse> {
  return eventJson(405, { error: "method_not_allowed" }, { Allow: "POST, OPTIONS" });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  // A visitor who refuses measurement (DNT / GPC) is answered but never stored.
  if (request.headers.get("sec-gpc") === "1" || request.headers.get("dnt") === "1") {
    return eventJson(200, { ok: true });
  }

  if (isRateLimited(visitorKey(request))) {
    return eventJson(429, { error: "rate_limited" });
  }

  let body: unknown = {};
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return eventJson(400, { error: "body_too_large" });
    body = raw ? JSON.parse(raw) : {};
  } catch {
    return eventJson(400, { error: "invalid_json" });
  }

  const parsed = parseEvent(body);
  if (!parsed.ok) return eventJson(400, { error: parsed.error });

  const event = parsed.event;
  // Automated checks (x-shipsite-probe / x-shipsite-qa-visit) are kept out of the owner's counts.
  if (isProbeRequest(request) || event.props.probe) event.props.probe = 1;

  const db = await resolveEventDB();
  if (!db) {
    // No D1 binding in this runtime (e.g. plain `next start`): the edge Worker
    // that owns /api/* keeps the stored copy. Measurement never breaks the page.
    console.warn("[shipsite-events] D1 binding DB unavailable in this runtime; event not stored here");
    return eventJson(200, { ok: true });
  }

  try {
    await db
      .prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(makeEventId(), event.name, event.path, JSON.stringify(event.props), event.occurredAt, event.sid)
      .run();
  } catch (error) {
    console.error("[shipsite-events] failed to store event", error);
  }
  return eventJson(200, { ok: true });
}
