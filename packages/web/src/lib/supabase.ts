import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function lazyClient(role: 'anon' | 'service'): SupabaseClient {
  let client: SupabaseClient | undefined;

  function getClient(): SupabaseClient {
    if (role === 'service' && typeof window !== 'undefined') {
      throw new Error('Supabase admin access is server-only');
    }

    if (client) return client;

    // 预览环境只使用独立配置，不回退到生产环境凭据。
    const preview = process.env.NEXT_PUBLIC_BUILD_ENV === 'preview';
    const url = preview
      ? process.env.NEXT_PUBLIC_PREVIEW_SUPABASE_URL
      : process.env.NEXT_PUBLIC_SUPABASE_URL;

    let key: string | undefined;
    if (role === 'service') {
      key = preview
        ? process.env.PREVIEW_SUPABASE_SERVICE_ROLE_KEY
        : process.env.SUPABASE_SERVICE_ROLE_KEY;
    } else {
      key = preview
        ? process.env.NEXT_PUBLIC_PREVIEW_SUPABASE_ANON_KEY
        : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    }

    if (!url?.trim() || !key?.trim()) {
      throw new Error('Supabase unavailable: missing runtime configuration');
    }

    client = createClient(url, key);
    return client;
  }

  // 保留现有调用接口，并将方法绑定到实际客户端实例。
  return new Proxy({} as SupabaseClient, {
    get(_target, property) {
      const instance = getClient();
      const value = Reflect.get(instance, property);
      return typeof value === 'function' ? value.bind(instance) : value;
    },
  });
}

export const supabase = lazyClient('anon');
export const supabaseAdmin = lazyClient('service');
