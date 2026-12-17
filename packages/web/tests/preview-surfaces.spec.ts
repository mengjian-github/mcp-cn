import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { applicationFetch, PREVIEW_MARKER_ATTRIBUTE } from '../src/utils/base';

/**
 * Browser-level isolation coverage for the candidate homepage and Playground.
 *
 * Every request is intercepted before it leaves the harness: only the candidate
 * origin and its candidate-local /api routes may be reached. Live application,
 * data and CDN destinations are aborted and fail the case - a blocked request is
 * never counted as functional success.
 *
 * The browser cases need a browser runtime (playwright by default) and a
 * deployed candidate URL (PREVIEW_BASE_URL). When either is unavailable the case
 * is reported as skipped/blocked, never as a pass.
 */

// Resolved at runtime only so the repository needs no new locked dependency.
const BROWSER_RUNTIME_MODULE = process.env.PREVIEW_BROWSER_MODULE ?? 'playwright';
const CANDIDATE_BASE_URL = (
  process.env.PREVIEW_BASE_URL ??
  process.env.SHIPSITE_PREVIEW_URL ??
  ''
).trim();

const LIVE_ORIGINS = [
  'https://mcp-cn.com',
  'https://mcp-cn.vercel.app',
  'https://cdn.jsdelivr.net',
];

const CANDIDATE_SERVER = {
  server_id: 101,
  qualified_name: 'candidate/server',
  display_name: 'Controlled candidate server',
  description: 'Preview-only fixture served from the isolated candidate store',
  creator: 'Candidate fixture',
  package_url: 'https://www.npmjs.com/package/candidate-server',
  logo: '',
  connections: '[]',
  created_at: '2025-12-17T00:00:00.000Z',
  updated_at: '2025-12-17T00:00:00.000Z',
  use_count: 4,
  tag: 'candidate',
  is_domestic: true,
  type: 2,
};

interface SurfaceCase {
  path: string;
  surface: string;
}

interface ViewportCase {
  name: string;
  viewport: { width: number; height: number };
  userAgent: string;
  isMobile: boolean;
  hasTouch: boolean;
  deviceScaleFactor: number;
}

const SURFACES: SurfaceCase[] = [
  { path: '/', surface: 'home' },
  { path: '/playground', surface: 'playground' },
];

const VIEWPORTS: ViewportCase[] = [
  {
    name: 'desktop',
    viewport: { width: 1440, height: 900 },
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    isMobile: false,
    hasTouch: false,
    deviceScaleFactor: 1,
  },
  {
    name: 'mobile',
    viewport: { width: 390, height: 844 },
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
  },
];

interface ApiCall {
  url: string;
  method: string;
  body: string | null;
}

/* eslint-disable @typescript-eslint/no-explicit-any -- the browser runtime is optional and untyped here. */

async function loadBrowserRuntime(t: TestContext): Promise<any> {
  if (!CANDIDATE_BASE_URL) {
    t.skip('blocked: PREVIEW_BASE_URL (deployed candidate URL) was not provided');
    return null;
  }

  let base: URL;
  try {
    base = new URL(CANDIDATE_BASE_URL);
  } catch {
    t.skip('blocked: PREVIEW_BASE_URL is not a valid URL');
    return null;
  }
  if (base.protocol !== 'https:' && base.protocol !== 'http:') {
    t.skip('blocked: PREVIEW_BASE_URL must use HTTP(S)');
    return null;
  }

  try {
    const runtime = await import(BROWSER_RUNTIME_MODULE);
    if (!runtime?.chromium) {
      t.skip(`blocked: ${BROWSER_RUNTIME_MODULE} exposes no chromium runtime`);
      return null;
    }
    return runtime;
  } catch {
    t.skip(
      `blocked: no browser runtime available (${BROWSER_RUNTIME_MODULE} is not installed)`,
    );
    return null;
  }
}

async function runCandidateSurface(
  t: TestContext,
  surface: SurfaceCase,
  viewport: ViewportCase,
): Promise<void> {
  const runtime = await loadBrowserRuntime(t);
  if (!runtime) return;

  const base = new URL(CANDIDATE_BASE_URL);
  let browser: any;
  try {
    browser = await runtime.chromium.launch();
  } catch (error) {
    t.skip(`blocked: candidate browser could not launch (${String(error)})`);
    return;
  }

  const blocked: string[] = [];
  const failedAssets: string[] = [];
  const otherFailures: string[] = [];
  const apiCalls: ApiCall[] = [];
  const assets = { styles: 0, scripts: 0, images: 0 };

  try {
    const context = await browser.newContext({
      viewport: viewport.viewport,
      userAgent: viewport.userAgent,
      isMobile: viewport.isMobile,
      hasTouch: viewport.hasTouch,
      deviceScaleFactor: viewport.deviceScaleFactor,
      serviceWorkers: 'allow',
    });
    const page = await context.newPage();

    page.on('response', (response: any) => {
      const url = new URL(response.url());
      if (url.origin !== base.origin) return;
      const status = response.status();
      const contentType = String(response.headers()['content-type'] ?? '');
      const isBuildAsset = url.pathname.startsWith('/_next/static/');

      if (status >= 400) {
        if (
          isBuildAsset ||
          contentType.includes('text/css') ||
          contentType.includes('javascript')
        ) {
          failedAssets.push(`${status} ${response.url()}`);
        } else {
          otherFailures.push(`${status} ${response.url()}`);
        }
        return;
      }

      if (contentType.includes('text/css')) assets.styles += 1;
      if (isBuildAsset && contentType.includes('javascript')) assets.scripts += 1;
      if (contentType.startsWith('image/')) assets.images += 1;
    });

    await page.route('**/*', async (route: any) => {
      const request = route.request();
      const url = new URL(request.url());

      // Reject every live or foreign destination before it is transmitted.
      if (url.origin !== base.origin || LIVE_ORIGINS.includes(url.origin)) {
        blocked.push(request.url());
        await route.abort('blockedbyclient');
        return;
      }

      if (!url.pathname.startsWith('/api/')) {
        await route.continue();
        return;
      }

      const method = request.method();
      apiCalls.push({ url: request.url(), method, body: request.postData() });

      const isolatedJson = (value: unknown) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          headers: {
            'cache-control': 'private, no-store, max-age=0',
            'x-shipsite-data-environment': 'preview',
            'x-shipsite-cache-namespace': 'candidate-preview-fixture',
          },
          body: JSON.stringify(value),
        });

      if (url.pathname === '/api/servers' && method === 'GET') {
        await isolatedJson({
          code: 0,
          message: 'success',
          data: [CANDIDATE_SERVER],
          pagination: { total: 1, page: 1, pageSize: 100 },
        });
        return;
      }
      if (url.pathname === '/api/servers/get_details') {
        await isolatedJson({ code: 0, message: 'success', data: CANDIDATE_SERVER });
        return;
      }
      if (url.pathname === '/api/meta_info/get_tools') {
        await isolatedJson({
          code: 0,
          message: 'success',
          data: { tools: [{ name: 'candidate_tool', description: 'fixture' }] },
        });
        return;
      }
      if (url.pathname === '/api/version') {
        await isolatedJson({ version: '1.0.0', buildTime: 0, timestamp: Date.now() });
        return;
      }
      if (url.pathname === '/api/servers/increment-use-count' && method === 'POST') {
        await isolatedJson({ code: 0, message: 'success' });
        return;
      }

      blocked.push(request.url());
      await route.abort('blockedbyclient');
    });

    await page.goto(new URL(surface.path, base).toString(), { waitUntil: 'load' });
    await page.waitForSelector('html[data-shipsite-hydrated="1"]');
    await page.waitForSelector(`[data-shipsite-surface="${surface.surface}"]`);

    const marker = await page.getAttribute('html', PREVIEW_MARKER_ATTRIBUTE);
    assert.ok(marker, `${surface.path} did not render the candidate marker`);

    const stylesApplied = await page.evaluate(() =>
      getComputedStyle(document.body).backgroundImage.includes('gradient'),
    );
    assert.ok(stylesApplied, `${surface.path} rendered without the candidate stylesheet`);

    if (surface.surface === 'home') {
      await page.waitForFunction(
        (name: string) => document.body.innerText.includes(name),
        CANDIDATE_SERVER.display_name,
      );
      const homeText = await page.evaluate(() => document.body.innerText);
      assert.match(homeText, /MCP Hub 中国/);
      assert.match(homeText, /精选优质 MCP 服务平台/);

      // Interactive filtering proves the candidate scripts run, not just HTML.
      await page.fill('input[type="search"]', 'no-such-candidate-service');
      await page.waitForFunction(() =>
        document.body.innerText.includes('未找到匹配的服务器'),
      );
      await page.fill('input[type="search"]', '');
      await page.waitForFunction(
        (name: string) => document.body.innerText.includes(name),
        CANDIDATE_SERVER.display_name,
      );
    } else {
      const playgroundText = await page.evaluate(() => document.body.innerText);
      assert.match(playgroundText, /MCP Playground/);
      for (const feature of ['互动式体验', '实时示例', '高效开发', '学习资源']) {
        assert.ok(playgroundText.includes(feature), `missing playground feature ${feature}`);
      }
    }

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    assert.ok(
      overflow <= 1,
      `${surface.path} overflows the ${viewport.name} viewport by ${overflow}px`,
    );

    // Usage counter must reach only the candidate-local route.
    const counter = await page.evaluate(async () => {
      const response = await fetch('/api/servers/increment-use-count', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ qualifiedName: 'candidate/server' }),
      });
      return { status: response.status, payload: await response.json() };
    });
    assert.equal(counter.status, 200);
    assert.equal(counter.payload.code, 0);

    const counterCall = apiCalls.find(
      (call) => new URL(call.url).pathname === '/api/servers/increment-use-count',
    );
    assert.ok(counterCall, 'usage counter never reached the candidate route');
    assert.equal(new URL(counterCall.url).origin, base.origin);
    assert.equal(counterCall.method, 'POST');
    assert.deepEqual(JSON.parse(counterCall.body ?? '{}'), {
      qualifiedName: 'candidate/server',
    });

    for (const call of apiCalls) {
      assert.equal(new URL(call.url).origin, base.origin);
      assert.ok(call.url.startsWith(base.origin + '/api/'));
    }

    // No service worker or browser cache may survive on a candidate preview.
    await page.waitForFunction(
      async () => {
        const registrations = navigator.serviceWorker
          ? await navigator.serviceWorker.getRegistrations()
          : [];
        const keys = 'caches' in window ? await window.caches.keys() : [];
        return registrations.length === 0 && keys.length === 0;
      },
      undefined,
      { timeout: 20000 },
    );

    assert.deepEqual(
      blocked,
      [],
      `preview attempted non-candidate destinations: ${blocked.join(', ')}`,
    );
    assert.deepEqual(
      failedAssets,
      [],
      `required candidate assets failed: ${failedAssets.join(', ')}`,
    );
    assert.ok(assets.scripts > 0, 'no candidate script bundle loaded');
    assert.ok(assets.styles > 0 || stylesApplied, 'no candidate stylesheet loaded');
    if (assets.images === 0) {
      t.diagnostic('no successful candidate image response was observed');
    }
    for (const failure of otherFailures) {
      t.diagnostic(`candidate response failure (non-asset): ${failure}`);
    }

    await context.close();
  } finally {
    await browser.close();
  }
}

for (const surface of SURFACES) {
  for (const viewport of VIEWPORTS) {
    test(`candidate ${surface.path} renders isolated content at ${viewport.name} size`, async (t) => {
      await runCandidateSurface(t, surface, viewport);
    });
  }
}

/*
 * Runnable without a browser: the shared application-data helper must stay
 * candidate-local and cache-free in previews while production keeps its options.
 */

interface RecordedFetch {
  url: string;
  init?: RequestInit;
}

function setGlobal(name: string, value: unknown): void {
  const globals = globalThis as unknown as Record<string, unknown>;
  if (value === undefined) delete globals[name];
  else globals[name] = value;
}

function stubBrowserEnvironment(marker: string | null) {
  const globals = globalThis as unknown as Record<string, unknown>;
  const original = {
    document: globals.document,
    window: globals.window,
    fetch: globals.fetch,
  };
  const calls: RecordedFetch[] = [];

  setGlobal('document', {
    documentElement: {
      getAttribute: (name: string) => (name === PREVIEW_MARKER_ATTRIBUTE ? marker : null),
    },
  });
  setGlobal('window', { location: { origin: 'https://candidate.test' } });
  setGlobal('fetch', (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init });
    return new Response('{}', {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }) as typeof fetch);

  return {
    calls,
    restore() {
      setGlobal('document', original.document);
      setGlobal('window', original.window);
      setGlobal('fetch', original.fetch);
    },
  };
}

test('preview application data stays candidate-local and bypasses browser caches', async () => {
  const environment = stubBrowserEnvironment('candidate-1');
  try {
    await applicationFetch('/api/servers?pageSize=100');
    assert.equal(environment.calls.length, 1);
    assert.equal(environment.calls[0].url, '/api/servers?pageSize=100');
    assert.equal(environment.calls[0].init?.cache, 'no-store');
    assert.equal(
      new Headers(environment.calls[0].init?.headers).get('Pragma'),
      'no-cache',
    );

    await assert.rejects(applicationFetch('https://mcp-cn.com/api/servers'));
    await assert.rejects(applicationFetch('https://mcp-cn.vercel.app/api/servers'));
    assert.equal(environment.calls.length, 1, 'a live destination was contacted');
  } finally {
    environment.restore();
  }
});

test('production application data keeps its original request options', async () => {
  const environment = stubBrowserEnvironment(null);
  try {
    await applicationFetch('/api/servers?pageSize=100', { cache: 'force-cache' });
    assert.equal(environment.calls.length, 1);
    assert.equal(environment.calls[0].url, '/api/servers?pageSize=100');
    assert.equal(environment.calls[0].init?.cache, 'force-cache');
  } finally {
    environment.restore();
  }
});
