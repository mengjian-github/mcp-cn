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

// Preview mode and candidate identity come exclusively from deployment bindings.
// A branch alias or the production Vercel domain is not an immutable candidate.
const CANDIDATE_ORIGIN = /^https:\/\/mcp-cn-(?!git-)[a-z0-9]+-[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.vercel\.app$/;
const VERSION_ID = /^[A-Za-z0-9_-]{1,128}$/;
const PREVIEW_HEADERS = [
  'accept', 'accept-language', 'content-type', 'user-agent', 'range', 'if-range',
  'rsc', 'next-router-state-tree', 'next-router-prefetch',
  'next-router-segment-prefetch', 'next-url', 'next-action',
];

function privateResponse(response) {
  const result = new Response(response.body, response);
  for (const name of ['CF-Cache-Status', 'CF-Cached-At', 'Age', 'Expires', 'Vercel-CDN-Cache-Control', 'X-Shipsite-Candidate']) {
    result.headers.delete(name);
  }
  result.headers.set('Cache-Control', 'private, no-store, max-age=0');
  result.headers.set('CDN-Cache-Control', 'no-store');
  result.headers.set('Cloudflare-CDN-Cache-Control', 'no-store');
  return result;
}

function unavailable(status = 503) {
  return privateResponse(new Response('Candidate preview unavailable', { status }));
}

function candidateFetch(url, method, headers = new Headers(), body = null) {
  headers.set('Cache-Control', 'no-cache, no-store');
  headers.set('Pragma', 'no-cache');
  return fetch(url.toString(), {
    method,
    headers,
    body,
    duplex: 'half',
    redirect: 'manual',
    cf: { cacheEverything: false, cacheTtl: -1 },
  });
}

function candidateResponse(response, target) {
  const result = privateResponse(response);
  // Never follow upstream redirects or send the browser to another deployment.
  for (const name of ['Location', 'X-Nextjs-Redirect', 'X-Action-Redirect', 'X-Middleware-Rewrite']) {
    const value = result.headers.get(name);
    if (value === null) continue;
    const destination = new URL(value, target);
    if (destination.origin !== target.origin || destination.username || destination.password ||
        destination.pathname.startsWith('//')) {
      return unavailable(502);
    }
    result.headers.set(name, destination.pathname + destination.search + destination.hash);
  }
  result.headers.delete('Refresh');
  if (result.headers.get('Content-Type')?.includes('text/html')) {
    // Client-side API calls must stay behind the shared preview boundary, too.
    result.headers.append('Content-Security-Policy', "connect-src 'self'");
  }
  return result;
}

async function forwardToCandidate(request, env, incoming) {
  const origin = env.PREVIEW_ORIGIN;
  const version = env.SHIPSITE_VERSION_ID;
  if (incoming.protocol !== 'https:' || incoming.hostname === 'mcp-cn.com' ||
      typeof origin !== 'string' || !CANDIDATE_ORIGIN.test(origin) ||
      typeof version !== 'string' || !VERSION_ID.test(version)) {
    return unavailable();
  }

  const target = new URL(origin);
  if (target.origin !== origin || target.origin === incoming.origin || target.hostname.length > 74) {
    return unavailable();
  }

  // The build emits this marker only on a Vercel preview. Verify it on a static
  // page before forwarding even a single API read or write. Never cache proof.
  try {
    const proof = await candidateFetch(new URL('/playground', target), 'HEAD');
    if (proof.status !== 200 || proof.headers.get('X-Shipsite-Candidate') !== `${version}@${target.hostname}`) {
      return unavailable();
    }
  } catch {
    return unavailable();
  }

  // Assign URL components instead of resolving an untrusted //host/path.
  target.pathname = incoming.pathname;
  target.search = incoming.search;
  const headers = new Headers();
  for (const name of PREVIEW_HEADERS) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  if (request.headers.get('Origin') === incoming.origin) headers.set('Origin', target.origin);

  try {
    const response = await candidateFetch(target, request.method, headers, request.body);
    return candidateResponse(response, target);
  } catch {
    return unavailable(502);
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (env?.ENVIRONMENT === 'preview') {
      return forwardToCandidate(request, env, url);
    }
    // Unknown modes, shared hosts and mixed bindings must never default to live.
    if (env?.ENVIRONMENT !== 'production' || url.host !== 'mcp-cn.com' || env.PREVIEW_ORIGIN !== undefined) {
      return unavailable();
    }
    const pathname = url.pathname;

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
    duplex: 'half', // Required for streaming request bodies in Node's Fetch implementation.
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
