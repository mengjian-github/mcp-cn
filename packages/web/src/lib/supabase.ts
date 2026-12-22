import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase 客户端环境变量。
 * 构建阶段（如 Next 页面数据收集）可能没有这些变量，
 * 因此这里只读取、不在模块顶层立即创建客户端。
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

/** 惰性创建并缓存客户端，避免构建时因缺少环境变量而抛出 "supabaseUrl is required" */
function createLazyClient(key: string | undefined): SupabaseClient {
  let client: SupabaseClient | null = null;
  return new Proxy({} as SupabaseClient, {
    get(_target, prop) {
      if (!client) {
        if (!supabaseUrl) {
          throw new Error(
            "Supabase 环境变量未配置：缺少 NEXT_PUBLIC_SUPABASE_URL（构建或运行时请设置该变量）",
          );
        }
        client = createClient(supabaseUrl, key as string);
      }
      const value = Reflect.get(client, prop);
      return typeof value === "function" ? value.bind(client) : value;
    },
  });
}

// 客户端使用 anon key
export const supabase = createLazyClient(supabaseAnonKey);

// 服务端 API 使用 service role key (用于写操作)
export const supabaseAdmin = createLazyClient(supabaseServiceKey);
