/**
 * Cloudflare Worker - API缓存代理
 * 将频繁访问的API请求缓存在Cloudflare边缘，减少Vercel Function调用
 */

// 配置
const CONFIG = {
  // 你的Vercel域名
  VERCEL_DOMAIN: 'mcp-cn.vercel.app',
  // 缓存配置
  CACHE_SETTINGS: {
    '/api/servers': { ttl: 300, staleWhileRevalidate: 3600 }, // 5分钟缓存，1小时stale
    '/api/meta_info/get_tools': { ttl: 1800, staleWhileRevalidate: 7200 }, // 30分钟缓存
    '/api/servers/get_details': { ttl: 600, staleWhileRevalidate: 1800 }, // 10分钟缓存
  }
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    // Shipsite 事件上报：本 Worker 拥有 <domain>/api/* 路由，
    // POST /api/_site/events 在此直接写入 D1（绑定 DB，表 shipsite_events），不再转发源站，避免 404。
    if (pathname === '/api/_site/events') {
      return handleSiteEventRequest(request, env);
    }

    // 只处理API请求
    if (!pathname.startsWith('/api/')) {
      return fetch(request);
    }

    // 对于POST请求（如increment-use-count），直接转发到Vercel
    if (request.method === 'POST') {
      return forwardToVercel(request);
    }

    // 检查是否有缓存配置
    const cacheConfig = getCacheConfig(pathname);
    if (!cacheConfig) {
      return forwardToVercel(request);
    }

    // 构建缓存key
    const cacheKey = new Request(url.toString(), request);
    const cache = caches.default;

    // 尝试从缓存获取
    let response = await cache.match(cacheKey);

    if (response) {
      // 检查是否需要后台刷新
      const cacheAge = getCacheAge(response);
      if (cacheAge > cacheConfig.ttl) {
        // 后台刷新缓存
        ctx.waitUntil(refreshCache(cacheKey, request, cacheConfig));
      }

      // 添加缓存头
      response = new Response(response.body, response);
      response.headers.set('CF-Cache-Status', 'HIT');
      response.headers.set('Cache-Control', `public, max-age=${cacheConfig.ttl}, stale-while-revalidate=${cacheConfig.staleWhileRevalidate}`);

      return response;
    }

    // 缓存未命中，从Vercel获取
    response = await forwardToVercel(request);

    // 缓存响应（仅对成功响应）
    if (response.ok) {
      const responseToCache = response.clone();
      responseToCache.headers.set('CF-Cache-Status', 'MISS');
      responseToCache.headers.set('Cache-Control', `public, max-age=${cacheConfig.ttl}, stale-while-revalidate=${cacheConfig.staleWhileRevalidate}`);
      responseToCache.headers.set('CF-Cached-At', new Date().toISOString());

      ctx.waitUntil(cache.put(cacheKey, responseToCache));
    }

    return response;
  },
};

async function forwardToVercel(request) {
  const url = new URL(request.url);
  url.hostname = CONFIG.VERCEL_DOMAIN;

  const modifiedRequest = new Request(url.toString(), {
    method: request.method,
    headers: request.headers,
    body: request.body,
  });

  return fetch(modifiedRequest);
}

function getCacheConfig(pathname) {
  // 精确匹配
  if (CONFIG.CACHE_SETTINGS[pathname]) {
    return CONFIG.CACHE_SETTINGS[pathname];
  }

  // 模式匹配
  for (const [pattern, config] of Object.entries(CONFIG.CACHE_SETTINGS)) {
    if (pathname.startsWith(pattern)) {
      return config;
    }
  }

  return null;
}

function getCacheAge(response) {
  const cachedAt = response.headers.get('CF-Cached-At');
  if (!cachedAt) return Infinity;

  return (Date.now() - new Date(cachedAt).getTime()) / 1000;
}

async function refreshCache(cacheKey, originalRequest, cacheConfig) {
  try {
    const response = await forwardToVercel(originalRequest);

    if (response.ok) {
      const responseToCache = response.clone();
      responseToCache.headers.set('CF-Cache-Status', 'REFRESH');
      responseToCache.headers.set('Cache-Control', `public, max-age=${cacheConfig.ttl}, stale-while-revalidate=${cacheConfig.staleWhileRevalidate}`);
      responseToCache.headers.set('CF-Cached-At', new Date().toISOString());

      await caches.default.put(cacheKey, responseToCache);
    }
  } catch (error) {
    console.error('Cache refresh failed:', error);
  }
}

// ---------------------------------------------------------------------------
// Shipsite 事件上报：POST /api/_site/events
// 规则（owner-accounts.md "Events"）：
// - 只接收第一方前端事件 {name, path, props, sid}；服务端专属事件（purchase 等）一律 400。
// - 只保留短小的标量 props 与四个 utm_* 键；绝不存储原始 URL、查询串或访客标识。
// - x-shipsite-probe / x-shipsite-qa-visit（自动化请求）持久化 props.probe = 1。
// - DNT / GPC 拒测信号：应答但不落库。
// - 迁移见 packages/web/migrations（仅增量，无删除触发器，无自动清理）。
// ---------------------------------------------------------------------------

const SERVER_ONLY_EVENTS = new Set([
  'purchase',
  'refund',
  'paid_task',
  'checkout_started',
  'checkout_completed',
  'checkout_error',
  'checkout_expired',
  'payment_failed',
]);

const EVENT_NAME_RE = /^[a-z][a-z0-9_]{1,39}$/;
const SID_RE = /^[0-9a-f]{16}$/;
const PROP_KEY_RE = /^[a-z][a-z0-9_]{0,39}$/;
const SCALAR_STRING_RE = /^[A-Za-z0-9][A-Za-z0-9 .:+\-_]{0,127}$/;
const UTM_KEY_RE = /^utm_(source|medium|campaign|content)$/;
const UTM_VALUE_RE = /^[a-z0-9][a-z0-9_.-]{0,63}$/;
const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/;

// 永不存储的键：访客标识、会话/结账引用、凭据等
const DENY_PROP_KEYS = new Set([
  'sid', 'attempt_id', 'ref', 'sfr', 'email', 'phone', 'user_id', 'userid', 'uid',
  'username', 'ip', 'ip_address', 'token', 'secret', 'password', 'cookie',
  'session', 'session_id', 'order_id', 'checkout_id', 'customer_id',
]);

const MAX_BODY_BYTES = 16384;
const MAX_PROPS = 24;
const MAX_PROPS_JSON = 2048;
const RATE_WINDOW_MS = 60000;
const RATE_MAX_PER_WINDOW = 120;
const EVENT_RATE = new Map();
const PROP_DROP = Symbol('shipsite.prop.drop');

function eventResponse(status, payload, extraHeaders) {
  const headers = {
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, x-shipsite-probe, x-shipsite-qa-visit',
  };
  if (extraHeaders) Object.assign(headers, extraHeaders);
  if (payload !== undefined) headers['Content-Type'] = 'application/json; charset=utf-8';
  return new Response(payload === undefined ? null : JSON.stringify(payload), { status, headers });
}

function isProbeRequest(request) {
  const probe = request.headers.get('x-shipsite-probe');
  if (probe !== null && probe.trim() !== '' && probe.trim() !== '0') return true;
  const qaVisit = request.headers.get('x-shipsite-qa-visit');
  return qaVisit !== null && qaVisit.trim() !== '';
}

function isRateLimited(visitorKey) {
  const now = Date.now();
  let bucket = EVENT_RATE.get(visitorKey);
  if (!bucket || now - bucket.start > RATE_WINDOW_MS) {
    bucket = { start: now, count: 0 };
    EVENT_RATE.set(visitorKey, bucket);
  }
  bucket.count += 1;
  if (EVENT_RATE.size > 5000) {
    for (const [key, entry] of EVENT_RATE) {
      if (now - entry.start > RATE_WINDOW_MS) EVENT_RATE.delete(key);
    }
  }
  return bucket.count > RATE_MAX_PER_WINDOW;
}

function makeEventId() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let hex = '';
  for (const byte of bytes) hex += byte.toString(16).padStart(2, '0');
  return 'evt_' + hex;
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizePath(value) {
  if (typeof value !== 'string') return null;
  let path = value.trim();
  // 仅同站绝对路径；拒绝协议相对地址与完整 URL
  if (!path.startsWith('/') || path.startsWith('//')) return null;
  if (path.length > 2048) return null;
  const queryIndex = path.indexOf('?');
  if (queryIndex !== -1) path = path.slice(0, queryIndex); // 绝不存储查询串
  const hashIndex = path.indexOf('#');
  if (hashIndex !== -1) path = path.slice(0, hashIndex);
  if (CONTROL_CHARS_RE.test(path)) return null;
  return path || '/';
}

function sanitizeSid(value) {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value !== 'string' || !SID_RE.test(value)) return null;
  return value;
}

function resolveOccurredAt(value) {
  if (value === undefined || value === null || value === '') return new Date().toISOString();
  if (typeof value !== 'string') return null;
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return null;
  const now = Date.now();
  // 与 Worker 时钟相差过远的客户端时间一律拒绝
  if (time > now + 5 * 60 * 1000 || time < now - 24 * 60 * 60 * 1000) return null;
  return new Date(time).toISOString();
}

function cleanPropValue(key, value) {
  if (key === 'probe') return value ? 1 : PROP_DROP;
  if (UTM_KEY_RE.test(key)) {
    if (typeof value !== 'string') return PROP_DROP;
    const trimmed = value.trim();
    return UTM_VALUE_RE.test(trimmed) ? trimmed : PROP_DROP;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) && Math.abs(value) <= 1e15 ? value : PROP_DROP;
  }
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > 128) return PROP_DROP;
    // 短小纯标量白名单：URL、邮箱、查询串与访客输入的文本都不匹配
    return SCALAR_STRING_RE.test(trimmed) ? trimmed : PROP_DROP;
  }
  return PROP_DROP; // null、数组、嵌套对象一律不存
}

function sanitizeProps(input) {
  if (input === undefined || input === null) return {};
  if (!isPlainObject(input)) return null;
  const out = {};
  let kept = 0;
  for (const [key, value] of Object.entries(input)) {
    if (kept >= MAX_PROPS) break;
    if (!PROP_KEY_RE.test(key) || DENY_PROP_KEYS.has(key)) continue;
    if (key.startsWith('utm_') && !UTM_KEY_RE.test(key)) continue; // 只保留四个 utm 键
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

function parseEvent(body) {
  if (!isPlainObject(body)) return { ok: false, error: 'invalid_body' };
  const name = body.name;
  if (typeof name !== 'string' || !EVENT_NAME_RE.test(name)) return { ok: false, error: 'invalid_name' };
  if (SERVER_ONLY_EVENTS.has(name)) return { ok: false, error: 'server_only_event' };
  const path = sanitizePath(body.path);
  if (path === null) return { ok: false, error: 'invalid_path' };
  const sid = sanitizeSid(body.sid);
  if (sid === null) return { ok: false, error: 'invalid_sid' };
  const occurredAt = resolveOccurredAt(body.occurred_at !== undefined ? body.occurred_at : body.at);
  if (occurredAt === null) return { ok: false, error: 'invalid_occurred_at' };
  const props = sanitizeProps(body.props);
  if (props === null) return { ok: false, error: 'invalid_props' };
  return { ok: true, event: { name, path, props, occurredAt, sid } };
}

async function handleSiteEventRequest(request, env) {
  if (request.method === 'OPTIONS') return eventResponse(204, undefined);
  if (request.method !== 'POST') {
    return eventResponse(405, { error: 'method_not_allowed' }, { Allow: 'POST, OPTIONS' });
  }
  // 尊重访客的拒测信号（DNT / GPC）：应答但不落库
  if (request.headers.get('sec-gpc') === '1' || request.headers.get('dnt') === '1') {
    return eventResponse(200, { ok: true });
  }
  // 按访客限流；QA 的 x-shipsite-qa-visit 头存在时优先作为键
  const visitorKey = request.headers.get('x-shipsite-qa-visit') || request.headers.get('cf-connecting-ip') || 'unknown';
  if (isRateLimited(visitorKey)) return eventResponse(429, { error: 'rate_limited' });

  let body = {};
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return eventResponse(400, { error: 'body_too_large' });
    body = raw ? JSON.parse(raw) : {};
  } catch (error) {
    return eventResponse(400, { error: 'invalid_json' });
  }

  const parsed = parseEvent(body);
  if (!parsed.ok) return eventResponse(400, { error: parsed.error });

  const event = parsed.event;
  // 自动化检查（x-shipsite-probe / x-shipsite-qa-visit）不进入 owner 的统计
  if (isProbeRequest(request) || event.props.probe) event.props.probe = 1;

  if (!env || !env.DB) {
    console.warn('shipsite events: D1 binding "DB" missing; event accepted but not stored');
    return eventResponse(200, { ok: true });
  }

  try {
    await env.DB.prepare(
      'INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(
      makeEventId(),
      event.name,
      event.path,
      JSON.stringify(event.props),
      event.occurredAt,
      event.sid
    ).run();
  } catch (error) {
    console.error('shipsite events: failed to store event', error);
  }
  return eventResponse(200, { ok: true });
}
