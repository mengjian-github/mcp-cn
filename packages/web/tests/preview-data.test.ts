import assert from 'node:assert/strict';
import { after, afterEach, beforeEach, test } from 'node:test';
import { NextRequest } from 'next/server';
import { GET as listServers, POST as registerServer } from '../src/app/api/servers/route';
import { GET as getDetails } from '../src/app/api/servers/get_details/route';
import { POST as incrementUseCount } from '../src/app/api/servers/increment-use-count/route';
import { GET as getTools } from '../src/app/api/meta_info/get_tools/route';
import { GET as getVersion } from '../src/app/api/version/route';
import sitemap from '../src/app/sitemap';
import { PREVIEW_CACHE_NAMESPACE_HEADER } from '../src/lib/preview-data';

const ENV_KEYS = [
  'SHIPSITE_PREVIEW',
  'VERCEL_ENV',
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'PREVIEW_SUPABASE_URL',
  'PREVIEW_SUPABASE_ANON_KEY',
  'PREVIEW_SUPABASE_SERVICE_ROLE_KEY',
  'PREVIEW_CACHE_NAMESPACE',
  'CACHE_VERSION',
  'NEXT_PUBLIC_API_BASE_URL',
] as const;

const originalEnvironment = Object.fromEntries(
  ENV_KEYS.map((key) => [key, process.env[key]]),
);
const originalFetch = globalThis.fetch;

type FetchInit = RequestInit & { next?: { revalidate?: number } };
type FetchCall = { url: string; init?: FetchInit };

function resetProductionEnvironment() {
  for (const key of ENV_KEYS) {
    delete process.env[key];
  }
  process.env.VERCEL_ENV = 'production';
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://production.supabase.test';
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'production-anon-key';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'production-service-key';
  process.env.CACHE_VERSION = 'v1';
  process.env.NEXT_PUBLIC_API_BASE_URL = 'https://production-app.test';
}

function configureValidPreview() {
  process.env.SHIPSITE_PREVIEW = '1';
  process.env.VERCEL_ENV = 'preview';
  process.env.PREVIEW_SUPABASE_URL = 'https://candidate.supabase.test';
  process.env.PREVIEW_SUPABASE_ANON_KEY = 'candidate-anon-key';
  process.env.PREVIEW_SUPABASE_SERVICE_ROLE_KEY = 'candidate-service-key';
  process.env.PREVIEW_CACHE_NAMESPACE = 'candidate-task-d2532632';
}

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.toString();
  return input.url;
}

function jsonResponse(
  value: unknown,
  headers: Record<string, string> = {},
  status = 200,
): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });
}

function interceptFetch(
  calls: FetchCall[],
  handler: (call: FetchCall) => Response | Promise<Response>,
) {
  globalThis.fetch = (async (input: RequestInfo | URL, init?: FetchInit) => {
    const call = { url: requestUrl(input), init };
    calls.push(call);
    return handler(call);
  }) as typeof fetch;
}

function header(call: FetchCall, name: string): string | null {
  return new Headers(call.init?.headers).get(name);
}

const serverRow = {
  server_id: 101,
  qualified_name: 'candidate/server',
  display_name: 'Controlled candidate server',
  description: 'Preview-only fixture',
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

beforeEach(() => {
  resetProductionEnvironment();
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

after(() => {
  for (const key of ENV_KEYS) {
    const value = originalEnvironment[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  globalThis.fetch = originalFetch;
});

test('preview listing, detail and tool reads use only controlled isolated fixtures', async () => {
  configureValidPreview();
  const calls: FetchCall[] = [];

  interceptFetch(calls, (call) => {
    const url = new URL(call.url);
    assert.equal(url.origin, 'https://candidate.supabase.test');
    assert.equal(header(call, 'apikey'), 'candidate-anon-key');
    assert.equal(call.init?.cache, 'no-store');

    if (url.pathname === '/rest/v1/mcp_server_metainfo') {
      return jsonResponse({
        server_id: 101,
        tools: JSON.stringify([{ name: 'candidate_tool', description: 'fixture' }]),
      });
    }
    if (url.pathname === '/rest/v1/mcp_servers' && url.searchParams.has('server_id')) {
      return jsonResponse(serverRow);
    }
    if (url.pathname === '/rest/v1/mcp_servers') {
      return jsonResponse([serverRow], { 'content-range': '0-0/1' });
    }
    throw new Error(`Unexpected preview destination: ${call.url}`);
  });

  const listingResponse = await listServers(
    new NextRequest('https://candidate.test/api/servers?pageSize=10'),
  );
  assert.equal(listingResponse.status, 200);
  const listing = await listingResponse.json();
  assert.equal(listing.data[0].display_name, 'Controlled candidate server');
  assert.equal(listing.pagination.total, 1);
  assert.match(listingResponse.headers.get('cache-control') ?? '', /no-store/);
  assert.equal(listingResponse.headers.get('cdn-cache-control'), 'no-store');
  assert.equal(
    listingResponse.headers.get(PREVIEW_CACHE_NAMESPACE_HEADER),
    'candidate-task-d2532632',
  );

  const detailResponse = await getDetails(
    new NextRequest('https://candidate.test/api/servers/get_details?serverId=101'),
  );
  assert.equal(detailResponse.status, 200);
  const detail = await detailResponse.json();
  assert.equal(detail.data.qualified_name, 'candidate/server');

  const toolsResponse = await getTools(
    new NextRequest('https://candidate.test/api/meta_info/get_tools?serverId=101'),
  );
  assert.equal(toolsResponse.status, 200);
  const tools = await toolsResponse.json();
  assert.equal(tools.data.tools[0].name, 'candidate_tool');
  assert.equal(calls.length, 3);
});

test('preview usage counter writes to the isolated service-role destination with the expected payload', async () => {
  configureValidPreview();
  const calls: FetchCall[] = [];
  let updatePayload: Record<string, unknown> | undefined;

  interceptFetch(calls, (call) => {
    const url = new URL(call.url);
    assert.equal(url.origin, 'https://candidate.supabase.test');
    assert.equal(header(call, 'apikey'), 'candidate-service-key');
    assert.equal(url.pathname, '/rest/v1/mcp_servers');

    if (call.init?.method === 'GET') {
      return jsonResponse({ use_count: 4 });
    }
    if (call.init?.method === 'PATCH') {
      updatePayload = JSON.parse(String(call.init.body));
      return new Response(null, { status: 204 });
    }
    throw new Error(`Unexpected counter operation: ${call.init?.method}`);
  });

  const response = await incrementUseCount(
    new NextRequest('https://candidate.test/api/servers/increment-use-count', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ qualifiedName: 'candidate/server' }),
    }),
  );

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { code: 0, message: 'success' });
  assert.equal(calls.length, 2);
  assert.equal(updatePayload?.use_count, 5);
  assert.equal(typeof updatePayload?.updated_at, 'string');
  assert.match(
    calls[1].url,
    /qualified_name=eq\.candidate(%2F|\/)server/,
  );
});

test('missing preview write configuration fails closed before any outbound request', async () => {
  configureValidPreview();
  delete process.env.PREVIEW_SUPABASE_SERVICE_ROLE_KEY;
  const calls: FetchCall[] = [];
  interceptFetch(calls, () => {
    throw new Error('Network access must not occur with incomplete preview configuration');
  });

  const response = await incrementUseCount(
    new NextRequest('https://candidate.test/api/servers/increment-use-count', {
      method: 'POST',
      body: JSON.stringify({ qualifiedName: 'candidate/server' }),
    }),
  );
  assert.equal(response.status, 500);
  assert.equal(calls.length, 0);
});

test('production-equivalent preview URLs fail closed before listing network access', async () => {
  configureValidPreview();
  process.env.PREVIEW_SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const calls: FetchCall[] = [];
  interceptFetch(calls, () => {
    throw new Error('A production-equivalent preview URL must not be contacted');
  });

  const response = await listServers(
    new NextRequest('https://candidate.test/api/servers'),
  );
  assert.equal(response.status, 500);
  assert.equal(calls.length, 0);
});

test('inherited production credentials and shared cache namespaces are rejected', async () => {
  configureValidPreview();
  process.env.PREVIEW_SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  process.env.PREVIEW_CACHE_NAMESPACE = 'v1';
  const calls: FetchCall[] = [];
  interceptFetch(calls, () => {
    throw new Error('Inherited preview configuration must not reach the network');
  });

  const response = await getDetails(
    new NextRequest('https://candidate.test/api/servers/get_details?serverId=101'),
  );
  assert.equal(response.status, 500);
  assert.equal(calls.length, 0);
});

test('preview sitemap reads the isolated store directly without a Next data-cache entry', async () => {
  configureValidPreview();
  const calls: FetchCall[] = [];
  interceptFetch(calls, (call) => {
    const url = new URL(call.url);
    assert.equal(url.origin, 'https://candidate.supabase.test');
    assert.equal(call.init?.cache, 'no-store');
    return jsonResponse([serverRow]);
  });

  const entries = await sitemap();
  assert.equal(calls.length, 1);
  assert.ok(entries.some((entry) => entry.url === 'https://mcp-cn.com/server/101'));
});

test('production listing and version behavior retain their existing destinations and API contracts', async () => {
  const calls: FetchCall[] = [];
  interceptFetch(calls, (call) => {
    const url = new URL(call.url);
    assert.equal(url.origin, 'https://production.supabase.test');
    assert.equal(header(call, 'apikey'), 'production-anon-key');
    assert.notEqual(call.init?.cache, 'no-store');
    return jsonResponse([serverRow], { 'content-range': '0-0/1' });
  });

  const listingResponse = await listServers(
    new NextRequest('https://mcp-cn.com/api/servers?pageSize=10'),
  );
  assert.equal(listingResponse.status, 200);
  assert.equal(
    listingResponse.headers.get('cache-control'),
    'public, s-maxage=300, stale-while-revalidate=3600',
  );
  assert.equal(
    listingResponse.headers.get('cdn-cache-control'),
    'public, s-maxage=300',
  );
  assert.equal(listingResponse.headers.get(PREVIEW_CACHE_NAMESPACE_HEADER), null);
  const listing = await listingResponse.json();
  assert.equal(listing.code, 0);
  assert.equal(listing.pagination.total, 1);

  const versionResponse = await getVersion();
  assert.equal(versionResponse.status, 200);
  assert.equal(versionResponse.headers.get('cache-control'), 'no-cache, no-store, must-revalidate');
  assert.equal((await versionResponse.json()).version, '1.0.0');
  assert.equal(calls.length, 1);
});

test('production usage counter routing and payload remain unchanged under interception', async () => {
  const calls: FetchCall[] = [];
  let updatePayload: Record<string, unknown> | undefined;
  interceptFetch(calls, (call) => {
    const url = new URL(call.url);
    assert.equal(url.origin, 'https://production.supabase.test');
    assert.equal(header(call, 'apikey'), 'production-service-key');
    if (call.init?.method === 'GET') return jsonResponse({ use_count: 9 });
    if (call.init?.method === 'PATCH') {
      updatePayload = JSON.parse(String(call.init.body));
      return new Response(null, { status: 204 });
    }
    throw new Error(`Unexpected production counter operation: ${call.init?.method}`);
  });

  const response = await incrementUseCount(
    new NextRequest('https://mcp-cn.com/api/servers/increment-use-count', {
      method: 'POST',
      body: JSON.stringify({ qualifiedName: 'production/server' }),
    }),
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { code: 0, message: 'success' });
  assert.equal(updatePayload?.use_count, 10);
  assert.equal(calls.length, 2);
});

test('production sitemap keeps its configured application API route and revalidation contract', async () => {
  const calls: FetchCall[] = [];
  interceptFetch(calls, (call) => {
    assert.equal(call.url, 'https://production-app.test/api/servers');
    assert.equal(call.init?.next?.revalidate, 3600);
    return jsonResponse({ data: [serverRow] });
  });

  const entries = await sitemap();
  assert.equal(calls.length, 1);
  assert.ok(entries.some((entry) => entry.url === 'https://mcp-cn.com/server/101'));
});

test('the existing creation stub performs no hidden production operation in preview', async () => {
  configureValidPreview();
  const calls: FetchCall[] = [];
  interceptFetch(calls, () => {
    throw new Error('The creation stub must not perform an unexpected data operation');
  });

  const response = await registerServer(
    new Request('https://candidate.test/api/servers', {
      method: 'POST',
      body: JSON.stringify({ displayName: 'Candidate fixture' }),
    }),
  );
  assert.equal(response.status, 200);
  assert.equal((await response.json()).code, 0);
  assert.equal(calls.length, 0);
});
