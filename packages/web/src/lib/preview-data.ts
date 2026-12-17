/**
 * Server-side data isolation contract shared with preview deployments.
 *
 * A candidate deployment is identified only by trusted deployment environment
 * (`SHIPSITE_PREVIEW=1` or Vercel's `VERCEL_ENV=preview`), never by a request
 * header or hostname. Candidate deployments must provide all of:
 *   PREVIEW_SUPABASE_URL
 *   PREVIEW_SUPABASE_ANON_KEY
 *   PREVIEW_SUPABASE_SERVICE_ROLE_KEY
 *   PREVIEW_CACHE_NAMESPACE
 *
 * None of these variables is public. In particular, service-role credentials
 * must never be renamed with a NEXT_PUBLIC_ prefix.
 */

export const PREVIEW_CACHE_NAMESPACE_HEADER = 'x-shipsite-cache-namespace';
export const DATA_ENVIRONMENT_HEADER = 'x-shipsite-data-environment';

export class PreviewDataConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PreviewDataConfigurationError';
  }
}

export interface DataConfig {
  environment: 'production' | 'preview';
  supabaseUrl: string;
  supabaseAnonKey: string;
  supabaseServiceRoleKey: string;
  cacheNamespace: string;
}

type Environment = Record<string, string | undefined>;

export function isPreviewRuntime(env: Environment = process.env): boolean {
  const shipsitePreview = env.SHIPSITE_PREVIEW?.trim().toLowerCase();
  return (
    shipsitePreview === '1' ||
    shipsitePreview === 'true' ||
    env.VERCEL_ENV?.trim().toLowerCase() === 'preview'
  );
}

function required(env: Environment, name: string, preview: boolean): string {
  const value = env[name]?.trim();
  if (!value) {
    if (preview) {
      throw new PreviewDataConfigurationError(
        `Preview data isolation is not configured: ${name} is required`,
      );
    }
    throw new Error(`Missing required Supabase configuration: ${name}`);
  }
  return value;
}

function validateSupabaseUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new PreviewDataConfigurationError(
      'Preview data isolation is invalid: PREVIEW_SUPABASE_URL must be a valid URL',
    );
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new PreviewDataConfigurationError(
      'Preview data isolation is invalid: PREVIEW_SUPABASE_URL must use HTTP(S)',
    );
  }

  if (url.username || url.password) {
    throw new PreviewDataConfigurationError(
      'Preview data isolation is invalid: credentials must not be embedded in PREVIEW_SUPABASE_URL',
    );
  }

  return value;
}

function normalizedUrl(value: string): string {
  return value.replace(/\/+$/, '').toLowerCase();
}

function validatePreviewCacheNamespace(env: Environment): string {
  const namespace = required(env, 'PREVIEW_CACHE_NAMESPACE', true);
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(namespace)) {
    throw new PreviewDataConfigurationError(
      'Preview data isolation is invalid: PREVIEW_CACHE_NAMESPACE has an invalid format',
    );
  }

  const normalized = namespace.toLowerCase();
  const productionNamespace = env.CACHE_VERSION?.trim().toLowerCase();
  if (
    normalized === 'production' ||
    normalized === 'prod' ||
    normalized === 'public' ||
    normalized === 'v1' ||
    (productionNamespace !== undefined && normalized === productionNamespace)
  ) {
    throw new PreviewDataConfigurationError(
      'Preview data isolation is invalid: the preview cache namespace must not identify a production cache',
    );
  }

  return namespace;
}

/**
 * Resolve and validate the complete data configuration before a Supabase client
 * is constructed. Preview resolution deliberately has no fallback to public or
 * server-side production variables.
 */
export function resolveDataConfig(env: Environment = process.env): DataConfig {
  if (!isPreviewRuntime(env)) {
    return {
      environment: 'production',
      supabaseUrl: required(env, 'NEXT_PUBLIC_SUPABASE_URL', false),
      supabaseAnonKey: required(env, 'NEXT_PUBLIC_SUPABASE_ANON_KEY', false),
      supabaseServiceRoleKey: required(env, 'SUPABASE_SERVICE_ROLE_KEY', false),
      cacheNamespace: 'production',
    };
  }

  const supabaseUrl = validateSupabaseUrl(
    required(env, 'PREVIEW_SUPABASE_URL', true),
  );
  const supabaseAnonKey = required(env, 'PREVIEW_SUPABASE_ANON_KEY', true);
  const supabaseServiceRoleKey = required(
    env,
    'PREVIEW_SUPABASE_SERVICE_ROLE_KEY',
    true,
  );
  const cacheNamespace = validatePreviewCacheNamespace(env);

  const productionUrl = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (
    productionUrl &&
    normalizedUrl(supabaseUrl) === normalizedUrl(productionUrl)
  ) {
    throw new PreviewDataConfigurationError(
      'Preview data isolation is invalid: PREVIEW_SUPABASE_URL identifies the production data store',
    );
  }

  const productionCredentials = [
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim(),
    env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  ].filter((value): value is string => Boolean(value));

  if (
    productionCredentials.includes(supabaseAnonKey) ||
    productionCredentials.includes(supabaseServiceRoleKey)
  ) {
    throw new PreviewDataConfigurationError(
      'Preview data isolation is invalid: preview credentials must not reuse production credentials',
    );
  }

  if (supabaseAnonKey === supabaseServiceRoleKey) {
    throw new PreviewDataConfigurationError(
      'Preview data isolation is invalid: anonymous and service-role preview credentials must be different',
    );
  }

  return {
    environment: 'preview',
    supabaseUrl,
    supabaseAnonKey,
    supabaseServiceRoleKey,
    cacheNamespace,
  };
}

/**
 * Preview API payloads must bypass browser, CDN, Worker and Next data caches.
 * The namespace header also lets the routing Worker enforce a separate cache
 * partition if it later elects to cache an explicitly allowed preview route.
 * Production responses are left untouched.
 */
export function applyPreviewCacheIsolation<T extends { headers: Headers }>(
  response: T,
): T {
  if (!isPreviewRuntime()) {
    return response;
  }

  const config = resolveDataConfig();
  response.headers.set(
    'Cache-Control',
    'private, no-cache, no-store, max-age=0, must-revalidate',
  );
  response.headers.set('CDN-Cache-Control', 'no-store');
  response.headers.set('Surrogate-Control', 'no-store');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');
  response.headers.set(PREVIEW_CACHE_NAMESPACE_HEADER, config.cacheNamespace);
  response.headers.set(DATA_ENVIRONMENT_HEADER, 'preview');
  return response;
}
