import { supabase } from "@/lib/supabase";
import { ServerInfo } from "@/schema";

export interface ServerDirectoryResult {
  servers: ServerInfo[];
  error: string | null;
}

/**
 * 服务端加载 MCP 服务目录数据。
 * 与 /api/servers 路由使用相同的数据源与排序（按 use_count 降序，最多 100 条），
 * 失败时不抛出异常，交由调用方决定如何展示错误状态。
 */
export async function loadServerDirectory(): Promise<ServerDirectoryResult> {
  try {
    const { data, error } = await supabase
      .from("mcp_servers")
      .select("*")
      .order("use_count", { ascending: false })
      .limit(100);

    if (error) {
      return { servers: [], error: error.message || "获取服务器列表失败" };
    }

    return { servers: (data ?? []) as ServerInfo[], error: null };
  } catch (error) {
    console.error("loadServerDirectory error:", error);
    return {
      servers: [],
      error: error instanceof Error ? error.message : "获取服务器列表失败",
    };
  }
}
