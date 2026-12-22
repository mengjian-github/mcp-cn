import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase 客户端环境变量。
 * 构建阶段（如 Next 页面数据收集）可能没有这些变量，
 * 因此这里只读取、不在模块顶层立即创建客户端。
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

/** 环境变量缺失时返回明确错误信息，而不是抛出异常导致页面 500 */
function missingEnvMessage(key: string): string {
  return `Supabase 环境变量未配置：缺少 ${key}（构建或运行时请设置该变量）`;
}

/**
 * 惰性创建并缓存客户端，避免构建时因缺少环境变量而抛出 "supabaseUrl is required"。
 * 环境变量缺失时返回一个记录了错误信息的降级对象，
 * 调用方通过 then/catch 捕获 error，页面可展示错误状态并由客户端重试。
 */
function createLazyClient(key: string | undefined, missingKey: string): SupabaseClient {
  let client: SupabaseClient | null = null;
  return new Proxy({} as SupabaseClient, {
    get(_target, prop) {
      if (!client) {
        if (!supabaseUrl || !key) {
          // 返回一个带 error 的降级 thenable，让 supabase 查询链走 catch 分支
          const message = !supabaseUrl
            ? missingEnvMessage("NEXT_PUBLIC_SUPABASE_URL")
            : missingEnvMessage(missingKey);
          const rejected: Record<string, unknown> = {
            error: { message },
            data: null,
          };
          rejected.then = (
            onFulfilled?: (v: unknown) => unknown,
            onRejected?: (e: unknown) => unknown,
          ) => Promise.resolve({ data: null, error: { message } }).then(onFulfilled, onRejected);
          // prop 可能是 symbol，只有字符串属性才能作为索引使用
          return typeof prop === "string" && prop in rejected
            ? rejected[prop]
            : () => rejected;
        }
        client = createClient(supabaseUrl, key);
      }
      const value = Reflect.get(client, prop);
      return typeof value === "function" ? value.bind(client) : value;
    },
  });
}

// 客户端使用 anon key
export const supabase = createLazyClient(supabaseAnonKey, "NEXT_PUBLIC_SUPABASE_ANON_KEY");

// 服务端 API 使用 service role key (用于写操作)
export const supabaseAdmin = createLazyClient(supabaseServiceKey, "SUPABASE_SERVICE_ROLE_KEY");
