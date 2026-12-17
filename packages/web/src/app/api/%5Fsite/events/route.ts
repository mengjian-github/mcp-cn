import { NextResponse } from "next/server";
import { eventNamePattern, eventPath, eventProps, workerOnlyEvents } from "@/lib/site-events";
import { siteConfig } from "@/config/site-settings";

export const dynamic = "force-dynamic";

interface Database {
  prepare(sql: string): {
    bind(...values: string[]): {
      run(): Promise<{ success: boolean; meta?: { changes?: number } }>;
    };
  };
}

interface WorkerEnvironment {
  DB?: Database;
  SITE_EVENTS_ENV?: "preview" | "production";
}

// OpenNext exposes the request-scoped Worker environment under this symbol.
// Do not resolve a binding during Next's page-data collection or use a remote
// database URL/credential as a fallback outside the Worker.
function eventDatabase(): Database | undefined {
  const runtime = globalThis as typeof globalThis & {
    [key: symbol]: { env?: WorkerEnvironment } | undefined;
  };
  const env = runtime[Symbol.for("__cloudflare-context__")]?.env;
  const build = process.env.NEXT_PUBLIC_BUILD_ENV;
  if (build !== "preview" && build !== "production") return undefined;
  if (env?.SITE_EVENTS_ENV !== build) return undefined;
  return env.DB;
}

const limits = new Map<string, number>();
let windowStart = 0;

function allowRequest(request: Request): boolean {
  const minute = Math.floor(Date.now() / 60000);
  if (minute !== windowStart) {
    limits.clear();
    windowStart = minute;
  }
  const visit = request.headers.get("x-shipsite-qa-visit");
  const visitor = visit ? `qa:${visit.slice(0, 100)}` : `ip:${request.headers.get("cf-connecting-ip") || "local"}`;
  const count = limits.get(visitor) ?? 0;
  if (count >= 120 || (!count && limits.size >= 10000)) return false;
  limits.set(visitor, count + 1);
  return true;
}

function failure(status: number, error: string) {
  return NextResponse.json({ ok: false, error }, { status, headers: { "Cache-Control": "no-store" } });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

const maxBytes = 4096;

async function readEvent(request: Request): Promise<unknown> {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const buffer = new Uint8Array(maxBytes);
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.byteLength > maxBytes) {
        await reader.cancel();
        throw new RangeError("Event too large");
      }
      buffer.set(value, size);
      size += value.byteLength;
    }
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(buffer.subarray(0, size)));
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return failure(403, "cross_origin");
  if (!allowRequest(request)) return failure(429, "rate_limited");
  if (Number(request.headers.get("content-length")) > maxBytes) return failure(413, "event_too_large");

  let body: unknown;
  try {
    body = await readEvent(request);
  } catch (error) {
    return error instanceof RangeError ? failure(413, "event_too_large") : failure(400, "invalid_json");
  }
  if (!isObject(body)) return failure(400, "invalid_event");
  const { name, sid } = body;
  if (typeof name !== "string" || !eventNamePattern.test(name) || workerOnlyEvents.has(name)) {
    return failure(400, "invalid_event_name");
  }
  const path = eventPath(body.path);
  if (!path || (sid !== undefined && typeof sid !== "string")) return failure(400, "invalid_event");
  const input = body.props === undefined ? {} : body.props;
  if (!isObject(input) || Object.keys(input).length > 24) return failure(400, "invalid_props");
  if (Object.values(input).some((value) => !["string", "number", "boolean"].includes(typeof value))) {
    return failure(400, "invalid_props");
  }
  if (siteConfig.runtimePrivacy.analytics !== "aggregate") return failure(403, "measurement_disabled");

  const props = eventProps(name, input);
  if (request.headers.get("x-shipsite-probe") === "1" || request.headers.has("x-shipsite-qa-visit")) {
    props.probe = 1;
  }
  const db = eventDatabase();
  if (!db) return failure(503, "events_database_unavailable");

  try {
    const id = "evt_" + Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => byte.toString(16).padStart(2, "0")).join("");
    const result = await db.prepare(
      "INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind(id, name, path, JSON.stringify(props), new Date().toISOString(), "").run();
    if (!result.success || result.meta?.changes === 0) return failure(503, "event_not_saved");
    return NextResponse.json({ ok: true }, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch {
    return failure(503, "event_not_saved");
  }
}
