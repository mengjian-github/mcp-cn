import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { isDirectoryPreview } from './preview-directory';

// Keep the existing client exports while deferring initialization until an API
// actually needs a client. This also guards routes without preview fixtures.
function lazyClient(getKey: () => string | undefined): SupabaseClient {
  let client: SupabaseClient | undefined;
  return new Proxy({} as SupabaseClient, {
    get(_target, property) {
      if (isDirectoryPreview) {
        throw new Error('目录预览不支持数据库访问');
      }
      client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, getKey()!);
      const value = Reflect.get(client, property);
      return typeof value === 'function' ? value.bind(client) : value;
    },
  });
}

// 客户端使用 anon key
export const supabase = lazyClient(() => process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

// 服务端 API 使用 service role key (用于写操作)
export const supabaseAdmin = lazyClient(() => process.env.SUPABASE_SERVICE_ROLE_KEY);
