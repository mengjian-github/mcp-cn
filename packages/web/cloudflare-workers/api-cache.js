/**
 * Cloudflare Worker - API缓存代理
 * 将频繁访问的API请求缓存在Cloudflare边缘，减少Vercel Function调用
 */

// 配置
const PRODUCTION_HOST = 'mcp-cn.com';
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

    // 只处理API请求
    if (!pathname.startsWith('/api/')) {
      return fetch(request);
    }

    // 所有非正式主机的 API 请求必须在生产转发和缓存访问之前分流。
    if (url.hostname !== PRODUCTION_HOST) {
      return forwardToPreview(request, url, env);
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

function previewUnavailable() {
  return Response.json(
    { code: 503, message: '预览 API 暂不可用' },
    { status: 503, headers: { 'Cache-Control': 'no-store' } }
  );
}

function getPreviewTarget(env, url) {
  // 仅信任运行时明确确认隔离的 HTTPS 源，不复用正式环境的域名配置。
  const origin = env?.PREVIEW_API_ORIGIN;
  if (typeof origin !== 'string' || env.PREVIEW_API_ISOLATED !== 'true') {
    return null;
  }

  let target;
  try {
    target = new URL(origin);
  } catch {
    return null;
  }

  const host = target.hostname;
  const reservedHosts = [PRODUCTION_HOST, CONFIG.VERCEL_DOMAIN, 'localhost'];
  // 仅接受规范的独立域名源，拒绝凭据、端口、路径、查询、片段和 IP 地址。
  if (
    target.protocol !== 'https:' || target.port ||
    (origin !== target.origin && origin !== `${target.origin}/`) ||
    host.length > 253 ||
    !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host) ||
    host === url.hostname ||
    reservedHosts.some(domain => host === domain || host.endsWith(`.${domain}`))
  ) {
    return null;
  }

  target.pathname = url.pathname;
  target.search = url.search;
  return target;
}

async function forwardToPreview(request, url, env) {
  const target = getPreviewTarget(env, url);
  if (!target) return previewUnavailable();

  try {
    // 不透传客户端指定的主机、代理路由头或站点凭据。
    const headers = new Headers();
    for (const name of ['accept', 'accept-language', 'content-type', 'content-encoding']) {
      const value = request.headers.get(name);
      if (value !== null) headers.set(name, value);
    }
    headers.set('Cache-Control', 'no-store');

    const upstream = await fetch(new Request(target.toString(), {
      method: request.method,
      headers,
      body: request.body,
      duplex: 'half',
      redirect: 'manual',
      cf: { cacheTtlByStatus: { '100-599': -1 } },
    }));

    if (upstream.redirected || (upstream.status >= 300 && upstream.status < 400)) {
      return previewUnavailable();
    }

    const response = new Response(upstream.body, upstream);
    response.headers.set('Cache-Control', 'no-store');
    for (const name of ['CDN-Cache-Control', 'Cloudflare-CDN-Cache-Control', 'Surrogate-Control', 'Refresh', 'Location']) {
      response.headers.delete(name);
    }
    return response;
  } catch {
    return previewUnavailable();
  }
}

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
