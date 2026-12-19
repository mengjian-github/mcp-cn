import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { isPreview } from '@/lib/preview/mode';

// Do not construct even an anonymous SDK client in preview. Besides queries,
// the SDK can initiate auth refreshes, storage requests and realtime sockets.
function blockedClient(): SupabaseClient {
  return new Proxy({} as SupabaseClient, {
    get() {
      throw new Error('隔离预览禁止直接访问 Supabase');
    },
    set() {
      throw new Error('隔离预览禁止修改 Supabase 客户端');
    },
  });
}

// 客户端使用 anon key
export const supabase = isPreview
  ? blockedClient()
  : createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

// 服务端 API 使用 service role key (用于写操作)
export const supabaseAdmin = isPreview
  ? blockedClient()
  : createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
