/**
 * Shipsite first-party measurement events.
 *
 * POST /api/_site/events stores one validated, privacy-safe event in the
 * site's own D1 database (Worker binding `DB`, table `shipsite_events`).
 *
 * The route folder is named "%5Fsite" (URL-encoded underscore) so the
 * Next.js App Router exposes the public "/api/_site/events" URL segment;
 * a literal "_site" folder would be a private folder and never routed.
 *
 * Privacy contract:
 * - name must match ^[a-z][a-z0-9_]{1,39}$; server-only names
 *   (purchase, checkout_started, ...) are refused with 400.
 * - path must be a same-site page path; query strings and hashes are dropped.
 * - props keep only a few short scalar values; raw URLs, query strings,
 *   emails and visitor identifiers are never stored. Only validated
 *   utm_source, utm_medium, utm_campaign and placement utm_content survive.
 * - sid is stored only as sent after consent (16 lowercase hex) and is
 *   empty in aggregate mode. DNT and GPC requests store nothing.
 * - occurred_at is the Worker's own ISO time.
 */

import { getCloudflareContext } from "@opennextjs/cloudflare";

export const dynamic = "force-dynamic";

const EVENT_NAME_RE = /^[a-z][a-z0-9_]{1,39}$/;
const SID_RE = /^[0-9a-f]{16}$/;
const PROP_KEY_RE = /^[a-z][a-z0-9_]{0,39}$/;
const UTM_VALUE_RE = /^[a-z0-9][a-z0-9_.-]{0,39}$/;

/** Only the Worker's own code writes these (with "evs_" ids), never a browser. */
const SERVER_ONLY_EVENTS = new Set([
  "purchase",
  "refund",
  "paid_task",
  "checkout_started",
  "checkout_completed",
  "checkout_expired",
  "payment_failed",
  "checkout_error",
]);

const UTM_KEYS = new Set(["utm_source", "utm_medium", "utm_campaign", "utm_content"]);

/** Never stored, whatever the measurement mode. */
const BLOCKED_PROP_KEYS = new Set([
  "sid",
  "sfr",
  "email",
  "user_id",
  "userid",
  "ip",
  "ip_address",
  "order_id",
  "checkout_id",
  "checkout",
  "token",
  "access_token",
  "secret",
  "password",
  "cookie",
  "authorization",
  "fingerprint",
  "file_name",
  "filename",
  "title",
  "text",
  "query",
  "url",
  "href",
]);

/** Allowed only for consented session events (sid present). */
const SESSION_ONLY_PROP_KEYS = new Set(["attempt_id", "ref", "landing"]);

const MAX_BODY_BYTES = 16 * 1024;
const MAX_PROPS = 24;
const MAX_PROPS_JSON = 4096;
const MAX_PATH_LENGTH = 512;
const MAX_STRING_VALUE = 120;

/* ---------------------------------- D1 ---------------------------------- */

interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  run(): Promise<unknown>;
}

interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
}

function isD1Database(value: unknown): value is D1DatabaseLike {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { prepare?: unknown }).prepare === "function"
  );
}

async function getBindings(): Promise<Record<string, unknown>> {
  try {
    const context = (await getCloudflareContext()) as unknown as {
      env?: Record<string, unknown>;
    };
    return context.env ?? {};
  } catch {
    // Plain Node (next dev/start): no Worker context; the route answers 503.
    return (globalThis as { __env__?: Record<string, unknown> }).__env__ ?? {};
  }
}

/* ------------------------------ rate limits ----------------------------- */
// Best effort per Worker isolate; a durable shared limit would need a
// KV/DO binding that is out of scope for the additive events schema.
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_PER_WINDOW = 120;
const RATE_BUCKETS = new Map<string, { count: number; resetAt: number }>();

function rateLimitKey(request: Request): string {
  const qaVisit = request.headers.get("x-shipsite-qa-visit");
  if (qaVisit) return `qa:${qaVisit.slice(0, 64)}`;
  const forwarded = request.headers.get("x-forwarded-for");
  const ip =
    request.headers.get("cf-connecting-ip") ||
    (forwarded ? forwarded.split(",")[0].trim() : "") ||
    "unknown";
  return `ip:${ip}`;
}

function withinRateLimit(key: string): boolean {
  const now = Date.now();
  if (RATE_BUCKETS.size > 10_000) {
    for (const [bucketKey, bucket] of RATE_BUCKETS) {
      if (bucket.resetAt <= now) RATE_BUCKETS.delete(bucketKey);
    }
  }
  const bucket = RATE_BUCKETS.get(key);
  if (!bucket || bucket.resetAt <= now) {
    RATE_BUCKETS.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= RATE_MAX_PER_WINDOW;
}

/* ------------------------------ sanitizing ------------------------------ */

function sanitizePath(raw: unknown, requestHost: string | null): string | null {
  if (typeof raw !== "string") return null;
  let value = raw.trim();
  if (!value || value.length > 2048) return null;

  if (/^https?:\/\//i.test(value)) {
    // Same-site absolute URLs reduce to their pathname; other hosts are refused.
    try {
      const url = new URL(value);
      if (!requestHost || url.host.toLowerCase() !== requestHost.toLowerCase()) {
        return null;
      }
      value = url.pathname;
    } catch {
      return null;
    }
  }

  if (!value.startsWith("/") || value.startsWith("//")) return null;
  const queryIndex = value.indexOf("?");
  if (queryIndex !== -1) value = value.slice(0, queryIndex);
  const hashIndex = value.indexOf("#");
  if (hashIndex !== -1) value = value.slice(0, hashIndex);
  if (!value.startsWith("/") || /[\u0000-\u0020\u007f]/.test(value)) return null;
  return value.slice(0, MAX_PATH_LENGTH);
}

function isSafeStringValue(value: string): boolean {
  if (value.length === 0 || value.length > MAX_STRING_VALUE) return false;
  // No URLs, query strings, emails or other identifiers.
  if (value.includes("://") || /[?&=@]/.test(value)) return false;
  if (/^https?/i.test(value)) return false;
  if (/[\u0000-\u001f\u007f]/.test(value)) return false;
  return true;
}

type PropValue = string | number | boolean;

function sanitizeProps(raw: unknown, sessionMode: boolean): Record<string, PropValue> {
  const props: Record<string, PropValue> = {};
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return props;

  let kept = 0;
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (kept >= MAX_PROPS) break;
    if (!PROP_KEY_RE.test(key)) continue;
    if (BLOCKED_PROP_KEYS.has(key)) continue;
    if (!sessionMode && SESSION_ONLY_PROP_KEYS.has(key)) continue;

    if (key === "probe") {
      // Preserve the kit's probe flag, normalized to 1.
      if (value === 1 || value === "1" || value === true) {
        props.probe = 1;
        kept += 1;
      }
      continue;
    }

    if (UTM_KEYS.has(key)) {
      if (typeof value === "string" && UTM_VALUE_RE.test(value)) {
        props[key] = value;
        kept += 1;
      }
      continue;
    }

    if (typeof value === "string") {
      if (isSafeStringValue(value)) {
        props[key] = value;
        kept += 1;
      }
      continue;
    }
    if (typeof value === "number") {
      if (Number.isFinite(value) && Math.abs(value) < 1e12) {
        props[key] = value;
        kept += 1;
      }
      continue;
    }
    if (typeof value === "boolean") {
      props[key] = value;
      kept += 1;
    }
  }
  return props;
}

function makeEventId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let hex = "";
  for (const byte of bytes) hex += byte.toString(16).padStart(2, "0");
  return `evt_${hex}`;
}

/* --------------------------------- route -------------------------------- */

export async function POST(request: Request): Promise<Response> {
  const respond = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), {
      status,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });

  // Honor Do Not Track and Global Privacy Control: keep nothing.
  if (request.headers.get("sec-gpc") === "1" || request.headers.get("dnt") === "1") {
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  }

  if (!withinRateLimit(rateLimitKey(request))) {
    return respond(429, { error: "rate_limited" });
  }

  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return respond(413, { error: "payload_too_large" });
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return respond(400, { error: "invalid_body" });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return respond(400, { error: "invalid_json" });
  }

  const name = typeof body.name === "string" ? body.name : "";
  if (!EVENT_NAME_RE.test(name) || SERVER_ONLY_EVENTS.has(name)) {
    return respond(400, { error: "invalid_event_name" });
  }

  const path = sanitizePath(body.path, request.headers.get("host"));
  if (path === null) return respond(400, { error: "invalid_path" });

  // The Worker's clock is authoritative; a client time must at least parse.
  if (
    body.occurred_at !== undefined &&
    body.occurred_at !== null &&
    (typeof body.occurred_at !== "string" || Number.isNaN(Date.parse(body.occurred_at)))
  ) {
    return respond(400, { error: "invalid_occurred_at" });
  }
  const occurredAt = new Date().toISOString();

  let sid = "";
  if (body.sid !== undefined && body.sid !== null && body.sid !== "") {
    if (typeof body.sid !== "string" || !SID_RE.test(body.sid)) {
      return respond(400, { error: "invalid_sid" });
    }
    sid = body.sid;
  }

  const props = sanitizeProps(body.props, sid !== "");
  if (
    request.headers.get("x-shipsite-probe") === "1" ||
    request.headers.get("x-shipsite-qa-visit") !== null
  ) {
    props.probe = 1;
  }

  let propsJson = JSON.stringify(props);
  if (propsJson.length > MAX_PROPS_JSON) propsJson = "{}";

  const bindings = await getBindings();
  const db: unknown = bindings.DB; // The site's own D1 binding; never BILLING_DB.
  if (!isD1Database(db)) {
    return respond(503, { error: "event_storage_unavailable" });
  }

  try {
    await db
      .prepare(
        "INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)"
      )
      .bind(makeEventId(), name, path, propsJson, occurredAt, sid)
      .run();
  } catch {
    return respond(503, { error: "event_storage_unavailable" });
  }

  return respond(200, { ok: true });
}
