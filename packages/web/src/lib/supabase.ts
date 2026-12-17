import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { isPreviewRuntime, resolveDataConfig } from './preview-data';

/**
 * Resolve fetch at call time so tests and hosting runtimes can intercept every
 * request. Preview requests explicitly bypass Next's application data cache;
 * production requests retain their original request options.
 */
const dataFetch: typeof fetch = (input, init) => {
  if (isPreviewRuntime()) {
    return globalThis.fetch(input, { ...init, cache: 'no-store' });
  }
  return globalThis.fetch(input, init);
};

export function getSupabaseClient(): SupabaseClient {
  const config = resolveDataConfig();
  return createClient(config.supabaseUrl, config.supabaseAnonKey, {
    global: { fetch: dataFetch },
  });
}

export function getSupabaseAdminClient(): SupabaseClient {
  const config = resolveDataConfig();
  return createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
    global: { fetch: dataFetch },
  });
}

/**
 * Preserve the existing exports without constructing clients or reading live
 * configuration at module import/build time. The lazy boundary also ensures a
 * missing or production-equivalent preview configuration throws before any
 * outbound request can be initiated.
 */
function lazyClient(admin: boolean): SupabaseClient {
  return new Proxy({} as SupabaseClient, {
    get(_target, property) {
      const client = admin ? getSupabaseAdminClient() : getSupabaseClient();
      const value = Reflect.get(client, property) as unknown;
      return typeof value === 'function' ? value.bind(client) : value;
    },
  });
}

// Client reads use the anonymous key.
export const supabase = lazyClient(false);

// Server writes use the service-role key and remain server-only.
export const supabaseAdmin = lazyClient(true);
