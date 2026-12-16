import { normalizeSiteEvent, permitsMeasurement } from '@/lib/shipsite-events';
import { getEventsDatabase } from '@/lib/worker-bindings';

export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 4096;
const MAX_EVENTS_PER_MINUTE = 120;
const buckets = new Map<number, number>();
let bucketMinute = -1;
let rateSalt: Uint8Array | undefined;

function reply(status: number, error?: string): Response {
  return Response.json(error ? { error } : { ok: true }, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

// Keep only short-lived, salted counters in the isolate, never visitor addresses in D1.
async function rateLimited(headers: Headers): Promise<boolean> {
  const minute = Math.floor(Date.now() / 60000);
  if (minute !== bucketMinute) {
    buckets.clear();
    bucketMinute = minute;
    rateSalt = crypto.getRandomValues(new Uint8Array(16));
  }
  const qa = headers.get('x-shipsite-qa-visit');
  const visitor = qa ? `qa:${qa.slice(0, 128)}` : `ip:${headers.get('cf-connecting-ip') || 'local'}`;
  const input = new TextEncoder().encode(`${rateSalt!.join('.')}:${visitor}`);
  const hash = await crypto.subtle.digest('SHA-256', input);
  const key = new DataView(hash).getUint32(0);
  const count = buckets.get(key) || 0;
  if (count >= MAX_EVENTS_PER_MINUTE || (count === 0 && buckets.size >= 16384)) return true;
  buckets.set(key, count + 1);
  return false;
}

async function readBody(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let text = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new RangeError();
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

function eventId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return 'evt_' + Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function POST(request: Request): Promise<Response> {
  const { headers } = request;
  const url = new URL(request.url);
  const origin = headers.get('origin');
  if (headers.get('sec-fetch-site') === 'cross-site' || (origin && origin !== url.origin)) {
    return reply(403, 'forbidden');
  }
  if (headers.get('dnt') === '1' || headers.get('sec-gpc') === '1' ||
      !permitsMeasurement(headers.get('x-shipsite-consent') ?? undefined) ||
      !permitsMeasurement(headers.get('x-shipsite-analytics-consent') ?? undefined)) {
    return reply(403, 'measurement_disabled');
  }
  if (Number(headers.get('content-length')) > MAX_BODY_BYTES) return reply(413, 'payload_too_large');
  if (await rateLimited(headers)) return reply(429, 'rate_limited');

  let body: unknown;
  try {
    body = await readBody(request);
  } catch (error) {
    return error instanceof RangeError ? reply(413, 'payload_too_large') : reply(400, 'invalid_json');
  }

  const event = normalizeSiteEvent(body, url.hostname);
  if (!event) return reply(400, 'invalid_event');
  if (headers.get('x-shipsite-probe') === '1' || headers.has('x-shipsite-qa-visit')) {
    event.props.probe = 1;
  }

  try {
    const db = await getEventsDatabase();
    if (!db) return reply(503, 'storage_unavailable');
    const result = await db.prepare(
      'INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(
      eventId(), event.name, event.path, JSON.stringify(event.props), new Date().toISOString(), event.sid
    ).run();
    if (result.success !== true) return reply(503, 'storage_unavailable');
    return reply(201);
  } catch {
    return reply(503, 'storage_unavailable');
  }
}
