import { installation } from '@/lib/installation';
import { getEntry, workerDirectory } from '@/lib/worker-directory';
import { getSupabase } from '@/lib/supabase';
import type { ServerInfo } from '@/schema';

export interface ServerDetailResult {
  /** 找到的服务详情；null 表示不存在 */
  server: ServerInfo | null;
  /** 数据源临时不可用（区别于 not found） */
  unavailable: boolean;
}

/**
 * 服务端共享的服务详情查询。
 * 与 /api/servers/get_details 使用同一数据源，供详情页 SSR 与 API 复用。
 */
export async function getServerDetail(params: {
  serverId?: string;
  qualifiedName?: string;
}): Promise<ServerDetailResult> {
  const serverId = params.serverId || '';
  const qualifiedName = params.qualifiedName || '';
  try {
    const db = workerDirectory();
    const result = db
      ? await getEntry(db, qualifiedName, serverId)
      : qualifiedName
        ? await getSupabase()
            .from('mcp_servers')
            .select('*')
            .eq('qualified_name', qualifiedName)
            .single()
        : await getSupabase()
            .from('mcp_servers')
            .select('*')
            .eq('server_id', serverId)
            .single();

    if (result.error || !result.data) {
      return { server: null, unavailable: false };
    }

    const connections = installation(result.data);
    const server = {
      ...result.data,
      connections: connections ?? [],
      ...(!connections && { connectionsUnavailable: true }),
    } as ServerInfo;
    return { server, unavailable: false };
  } catch {
    return { server: null, unavailable: true };
  }
}
