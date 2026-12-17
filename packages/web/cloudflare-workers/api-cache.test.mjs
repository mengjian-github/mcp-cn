import assert from 'node:assert/strict';
import test from 'node:test';
import worker from './api-cache.js';

const LIVE = 'https://mcp-cn.com';
const VERCEL = 'https://mcp-cn.vercel.app';
const SHARED = 'https://shared-preview.example.test';
const CANDIDATE = 'https://mcp-cn-a1b2c3d4e-example.vercel.app';
const VERSION = 'candidate_2025-12-17';
const preview = {
  ENVIRONMENT: 'preview',
  PREVIEW_ORIGIN: CANDIDATE,
  SHIPSITE_VERSION_ID: VERSION,
};
const production = { ENVIRONMENT: 'production' };
const marker = `${VERSION}@${new URL(CANDIDATE).hostname}`;

// All fetches, including identity probes and background refreshes, must consume
// an explicit expectation. Record unexpected calls even if the Worker catches them.
function intercept(t, allowProductionCache = false) {
  const originalFetch = globalThis.fetch;
  const originalCaches = Object.getOwnPropertyDescriptor(globalThis, 'caches');
  const expected = [];
  const failures = [];
  const calls = [];
  const entries = new Map();
  const cacheCalls = [];
  const pending = [];
  const ctx = { waitUntil(promise) { pending.push(promise); } };

  globalThis.fetch = async (input, init) => {
    try {
      const request = input instanceof Request && !init ? input : new Request(input, init);
      calls.push([request.method, request.url]);
      const next = expected.shift();
      assert.ok(next, `Unexpected network request: ${request.method} ${request.url}`);
      assert.equal(request.method, next.method);
      assert.equal(request.url, next.url);
      if (!allowProductionCache) {
        assert.equal(new URL(request.url).origin, CANDIDATE);
        assert.equal(request.redirect, 'manual');
        assert.equal(init?.cf?.cacheTtl, -1);
        assert.match(request.headers.get('cache-control'), /no-store/);
      }
      await next.inspect?.(request);
      if (next.response instanceof Error) return Promise.reject(next.response);
      return next.response;
    } catch (error) {
      failures.push(error);
      throw error;
    }
  };

  const cache = {
    async match(key) {
      cacheCalls.push(['match', key.url]);
      return entries.get(key.url)?.clone();
    },
    async put(key, response) {
      cacheCalls.push(['put', key.url]);
      entries.set(key.url, response.clone());
    },
  };
  Object.defineProperty(globalThis, 'caches', {
    configurable: true,
    value: {
      get default() {
        if (!allowProductionCache) {
          const error = new Error('Preview touched the production cache');
          failures.push(error);
          throw error;
        }
        return cache;
      },
    },
  });

  async function drain() {
    while (pending.length) await Promise.all(pending.splice(0));
  }
  t.after(async () => {
    try {
      await drain();
      if (failures.length) throw failures[0];
      assert.deepEqual(expected.map(({ method, url }) => [method, url]), []);
    } finally {
      globalThis.fetch = originalFetch;
      if (originalCaches) Object.defineProperty(globalThis, 'caches', originalCaches);
      else delete globalThis.caches;
    }
  });

  function expect(method, url, response, inspect) {
    expected.push({ method, url, response, inspect });
  }
  function proof(response = new Response(null, {
    headers: { 'X-Shipsite-Candidate': marker },
  })) {
    expect('HEAD', `${CANDIDATE}/playground`, response, request => {
      assert.equal(request.headers.get('authorization'), null);
      assert.equal(request.headers.get('cookie'), null);
    });
  }
  return { expect, proof, calls, entries, cacheCalls, drain, ctx };
}

function route(harness, path, init = {}, env = preview, origin = SHARED) {
  return worker.fetch(new Request(`${origin}${path}`, init), env, harness.ctx);
}

function assertPrivate(response) {
  assert.match(response.headers.get('cache-control'), /no-store/);
  assert.equal(response.headers.get('cdn-cache-control'), 'no-store');
  assert.equal(response.headers.get('cloudflare-cdn-cache-control'), 'no-store');
  assert.equal(response.headers.get('cf-cached-at'), null);
  assert.equal(response.headers.get('cf-cache-status'), null);
}

test('candidate homepage and Playground HTML are served on desktop and mobile', async t => {
  const h = intercept(t);
  for (const agent of ['Mozilla/5.0 desktop', 'Mozilla/5.0 iPhone Mobile']) {
    for (const path of ['/', '/playground']) {
      const html = `<html><body>${VERSION} ${path} ${agent}</body></html>`;
      h.proof();
      h.expect('GET', CANDIDATE + path, new Response(html, {
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'public, s-maxage=300',
          'cdn-cache-control': 'public, s-maxage=300',
          'cf-cache-status': 'HIT',
          'cf-cached-at': 'old',
        },
      }), request => {
        assert.equal(request.headers.get('user-agent'), agent);
        assert.equal(request.headers.get('accept'), 'text/html');
      });
      const response = await route(h, path, { headers: { 'user-agent': agent, accept: 'text/html' } });
      assert.equal(response.status, 200);
      assert.equal(await response.text(), html);
      assert.match(response.headers.get('content-type'), /text\/html/);
      assertPrivate(response);
    }
  }
  assert.equal(h.calls.length, 8);
});

test('candidate Next.js chunks, CSS, image optimizer and public assets retain bytes and types', async t => {
  const h = intercept(t);
  for (const [path, type] of [
    ['/_next/static/chunks/app/playground/page-abc123.js?v=17', 'application/javascript'],
    ['/_next/static/css/abc123.css', 'text/css'],
    ['/_next/image?url=%2Flogo.svg&w=128&q=75', 'image/webp'],
    ['/favicon.svg', 'image/svg+xml'],
    ['/manifest.json', 'application/manifest+json'],
    ['/sw.js', 'application/javascript'],
  ]) {
    const bytes = new Uint8Array([0, 1, 17, 127, 255]);
    h.proof();
    h.expect('GET', CANDIDATE + path, new Response(bytes, {
      headers: { 'content-type': type, 'cache-control': 'public, max-age=31536000, immutable' },
    }));
    const response = await route(h, path);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), type);
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()), bytes);
    assertPrivate(response);
  }
});

test('framework navigation preserves the RSC query and headers without trusting routing headers', async t => {
  const h = intercept(t);
  const path = '/playground?_rsc=abc%2Bdef&part=1&part=2';
  const headers = {
    RSC: '1',
    'Next-Router-State-Tree': '%5B%22%22%5D',
    'Next-Router-Prefetch': '1',
    'Next-Url': '/',
    Host: 'mcp-cn.com',
    Forwarded: 'host=mcp-cn.com;proto=https',
    'X-Forwarded-Host': 'mcp-cn.vercel.app',
    'X-Original-URL': `${LIVE}/api/servers`,
    'X-Environment': 'production',
    'X-Preview-Origin': VERCEL,
    'X-Middleware-Subrequest': 'middleware',
    'X-Vercel-Deployment-Url': 'mcp-cn.vercel.app',
  };
  h.proof();
  h.expect('GET', CANDIDATE + path, new Response('candidate flight', {
    headers: { 'content-type': 'text/x-component', vary: 'RSC, Next-Router-State-Tree' },
  }), request => {
    for (const name of ['RSC', 'Next-Router-State-Tree', 'Next-Router-Prefetch', 'Next-Url']) {
      assert.equal(request.headers.get(name), headers[name]);
    }
    for (const name of ['Host', 'Forwarded', 'X-Forwarded-Host', 'X-Original-URL', 'X-Environment', 'X-Preview-Origin', 'X-Middleware-Subrequest', 'X-Vercel-Deployment-Url']) {
      assert.equal(request.headers.get(name), null);
    }
  });
  const response = await route(h, path, { headers });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'text/x-component');
  assert.equal(await response.text(), 'candidate flight');
  assertPrivate(response);
});

test('candidate API reads bypass production caches, including repeated requests', async t => {
  const h = intercept(t);
  for (const [index, path] of [
    '/api/servers?page=1&pageSize=10',
    '/api/servers?page=1&pageSize=10',
    '/api/servers/get_details?qualifiedName=demo%2Fserver',
    '/api/meta_info/get_tools?serverId=17',
    '/api/version',
  ].entries()) {
    h.proof();
    h.expect('GET', CANDIDATE + path, Response.json({ candidate: VERSION, index }, {
      headers: { 'cache-control': 'public, s-maxage=300', 'cdn-cache-control': 'public, s-maxage=300' },
    }));
    const response = await route(h, path);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { candidate: VERSION, index });
    assertPrivate(response);
  }
  assert.equal(h.calls.length, 10);
  assert.deepEqual(h.cacheCalls, []);
});

test('usage counter POST reaches only the verified candidate with its JSON body intact', async t => {
  const h = intercept(t);
  const path = '/api/servers/increment-use-count?source=playground';
  const body = JSON.stringify({ qualifiedName: 'fixture/preview-only' });
  h.proof();
  h.expect('POST', CANDIDATE + path, Response.json({ code: 0, candidate: VERSION }), async request => {
    assert.equal(request.headers.get('content-type'), 'application/json');
    assert.equal(request.headers.get('origin'), CANDIDATE);
    assert.equal(request.headers.get('x-forwarded-host'), null);
    assert.equal(await request.text(), body);
  });
  const response = await route(h, path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: SHARED, 'x-forwarded-host': 'mcp-cn.com' },
    body,
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { code: 0, candidate: VERSION });
  assert.deepEqual(h.calls, [['HEAD', `${CANDIDATE}/playground`], ['POST', CANDIDATE + path]]);
  assertPrivate(response);
});

test('missing, malformed, live and untrusted configuration fails before any network or cache access', async t => {
  const h = intercept(t);
  const invalid = [
    {},
    { ENVIRONMENT: 'development' },
    { ENVIRONMENT: 'preview' },
    { ...preview, SHIPSITE_VERSION_ID: '' },
    { ...preview, SHIPSITE_VERSION_ID: 'bad/version' },
    { ...preview, PREVIEW_ORIGIN: undefined },
    ...[LIVE, VERCEL, 'https://www.mcp-cn.com', 'https://mcp-cn-git-main-example.vercel.app',
      'https://other-project.vercel.app', 'https://attacker.example', 'http://mcp-cn-a1b2c3d4e-example.vercel.app',
      `${CANDIDATE}:8080`, `${CANDIDATE}/api`, `${CANDIDATE}?next=live`, `${CANDIDATE}#fragment`,
      'https://mcp-cn.com@mcp-cn-a1b2c3d4e-example.vercel.app', `${CANDIDATE}.attacker.example`, SHARED,
    ].map(PREVIEW_ORIGIN => ({ ...preview, PREVIEW_ORIGIN })),
    production,
    { ...preview, ENVIRONMENT: 'production' },
  ];
  for (const env of invalid) {
    for (const path of ['/', '/playground', '/_next/static/test.js', '/api/servers/increment-use-count']) {
      const response = await route(h, path, {
        method: path.startsWith('/api/') ? 'POST' : 'GET',
        headers: { host: 'mcp-cn.com', 'x-forwarded-host': 'mcp-cn.com', 'x-environment': 'production' },
      }, env);
      assert.equal(response.status, 503, JSON.stringify(env));
      assertPrivate(response);
    }
  }
  const wrongHost = await route(h, '/api/servers', {}, preview, LIVE);
  assert.equal(wrongHost.status, 503);
  const missingMode = await route(h, '/api/servers', {}, {}, LIVE);
  assert.equal(missingMode.status, 503);
  assert.deepEqual(h.calls, []);
});

test('an absent, stale, redirected or unavailable candidate proof cannot authorize a write', async t => {
  const h = intercept(t);
  for (const probe of [
    new Response(null),
    new Response(null, { headers: { 'X-Shipsite-Candidate': `stale@${new URL(CANDIDATE).hostname}` } }),
    new Response(null, { headers: { 'X-Shipsite-Candidate': `${VERSION}@mcp-cn.vercel.app` } }),
    new Response(null, { status: 307, headers: { location: VERCEL, 'X-Shipsite-Candidate': marker } }),
    new Response(null, { status: 403 }),
    new Error('candidate unavailable'),
  ]) {
    h.proof(probe);
    const response = await route(h, '/api/servers/increment-use-count', {
      method: 'POST', body: JSON.stringify({ qualifiedName: 'fixture/preview-only' }),
    });
    assert.equal(response.status, 503);
    assertPrivate(response);
  }
  assert.ok(h.calls.every(([method]) => method === 'HEAD'));
});

test('safe candidate redirects stay on the shared origin, external redirects never escape', async t => {
  const h = intercept(t);
  for (const [location, expected] of [
    ['/', '/'],
    [`${CANDIDATE}/playground?demo=17#start`, '/playground?demo=17#start'],
    ['../playground', '/playground'],
    [LIVE, null], [VERCEL, null], ['//mcp-cn.com/api/servers', null],
    ['https://unrelated.example/', null], [`${CANDIDATE}//mcp-cn.com`, null],
    ['javascript:alert(1)', null],
  ]) {
    h.proof();
    h.expect('GET', `${CANDIDATE}/home`, new Response(null, { status: 308, headers: { location } }));
    const response = await route(h, '/home');
    assert.equal(response.status, expected ? 308 : 502);
    assert.equal(response.headers.get('location'), expected);
    assertPrivate(response);
  }
  h.proof();
  h.expect('GET', `${CANDIDATE}/playground`, new Response('flight', {
    headers: { 'x-nextjs-redirect': `${LIVE}/playground` },
  }));
  assert.equal((await route(h, '/playground')).status, 502);
});

test('candidate failure is not a successful page or a fallback to the live site', async t => {
  const h = intercept(t);
  h.proof();
  h.expect('GET', `${CANDIDATE}/playground`, new Error('origin unavailable'));
  const unavailable = await route(h, '/playground');
  assert.equal(unavailable.status, 502);
  assertPrivate(unavailable);
  h.proof();
  h.expect('GET', `${CANDIDATE}/_next/static/missing.js`, new Response('missing', { status: 404 }));
  const missing = await route(h, '/_next/static/missing.js');
  assert.equal(missing.status, 404);
  assert.equal(await missing.text(), 'missing');
  assertPrivate(missing);
});

test('production keeps non-API passthrough and forwards uncached API queries and headers to Vercel', async t => {
  const h = intercept(t, true);
  for (const path of ['/', '/playground', '/_next/static/test.js', '/favicon.svg', '/api/version?check=17']) {
    const destination = (path.startsWith('/api/') ? VERCEL : LIVE) + path;
    h.expect('GET', destination, new Response('production'), request => {
      assert.equal(request.headers.get('x-test-header'), 'preserved');
      assert.equal(request.headers.get('authorization'), 'Bearer test-only');
    });
    const response = await route(h, path, { headers: {
      'x-test-header': 'preserved', authorization: 'Bearer test-only', 'x-environment': 'preview',
    } }, production, LIVE);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), 'production');
  }
  assert.deepEqual(h.cacheCalls, []);
});

test('production usage-counter POST bypasses cache and preserves its destination, method and body', async t => {
  const h = intercept(t, true);
  const path = '/api/servers/increment-use-count?source=fixture';
  const body = JSON.stringify({ qualifiedName: 'intercepted/never-sent' });
  h.expect('POST', VERCEL + path, Response.json({ code: 0 }), async request => {
    assert.equal(await request.text(), body);
    assert.equal(request.headers.get('content-type'), 'application/json');
    assert.equal(request.headers.get('x-test-header'), 'preserved');
  });
  const response = await route(h, path, {
    method: 'POST', body, headers: { 'content-type': 'application/json', 'x-test-header': 'preserved' },
  }, production, LIVE);
  assert.deepEqual(await response.json(), { code: 0 });
  assert.deepEqual(h.cacheCalls, []);
});

test('production retains cache keys, TTLs, hits, misses and background stale refresh', async t => {
  const h = intercept(t, true);
  for (const [path, ttl, stale] of [
    ['/api/servers?page=2', 300, 3600],
    ['/api/servers/get_details?serverId=17', 600, 1800],
    ['/api/meta_info/get_tools?serverId=17', 1800, 7200],
  ]) {
    const key = LIVE + path;
    const policy = `public, max-age=${ttl}, stale-while-revalidate=${stale}`;
    h.expect('GET', VERCEL + path, new Response('first'));
    const miss = await route(h, path, {}, production, LIVE);
    assert.equal(await miss.text(), 'first');
    await h.drain();
    const cached = h.entries.get(key);
    assert.equal(cached.headers.get('cf-cache-status'), 'MISS');
    assert.equal(cached.headers.get('cache-control'), policy);
    const hit = await route(h, path, {}, production, LIVE);
    assert.equal(hit.headers.get('cf-cache-status'), 'HIT');
    assert.equal(hit.headers.get('cache-control'), policy);
    assert.equal(await hit.text(), 'first');
    cached.headers.set('cf-cached-at', new Date(0).toISOString());
    h.expect('GET', VERCEL + path, new Response('refreshed'));
    const staleHit = await route(h, path, {}, production, LIVE);
    assert.equal(await staleHit.text(), 'first');
    await h.drain();
    assert.equal(h.entries.get(key).headers.get('cf-cache-status'), 'REFRESH');
    assert.equal(await h.entries.get(key).clone().text(), 'refreshed');
    assert.deepEqual(h.cacheCalls.slice(-5), [
      ['match', key], ['put', key], ['match', key], ['match', key], ['put', key],
    ]);
  }
});

test('production upstream errors remain uncached', async t => {
  const h = intercept(t, true);
  h.expect('GET', `${VERCEL}/api/servers`, new Response('upstream error', { status: 500 }));
  const response = await route(h, '/api/servers', {}, production, LIVE);
  assert.equal(response.status, 500);
  await h.drain();
  assert.equal(h.entries.size, 0);
});
