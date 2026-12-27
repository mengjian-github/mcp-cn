import { quickInstallReady } from './installation';
import type { ServerInfo } from '@/schema';
import type { McpServerModel } from '@/types/server';
import { listDirectory, workerDirectory } from './worker-directory';
import { getSupabase } from './supabase';

export async function pageOfServers(page: number, size: number, keywords?: string) {
  const db = workerDirectory();
  const result = db
    ? await listDirectory(db, keywords, page, size)
    : await queryLegacy(page, size, keywords);
  if (result.error || !result.data || result.count == null) throw new Error('Database unavailable');
  return {
    total: result.count,
    servers: (result.data as McpServerModel[]).map(row => ({
      ...row,
      is_domestic: row.is_domestic === true || Number(row.is_domestic) === 1,
      // Connection material is checked and returned by the detail endpoint only.
      quickInstallReady: quickInstallReady(row),
      connections: [],
    })),
  };
}

async function queryLegacy(page: number, size: number, keywords?: string) {
  let query = getSupabase().from('mcp_servers')
    .select('*', { count: 'exact' })
    .order('use_count', { ascending: false }).order('server_id');
  if (keywords) {
    const term = keywords.replace(/[%_,.()"*\\]/g, ' ').trim();
    if (!term) return { data: [], count: 0, error: null };
    query = query.or(`qualified_name.ilike.%${term}%,display_name.ilike.%${term}%`);
  }
  return query.range((page - 1) * size, page * size - 1);
}

export async function loadServerDirectory(): Promise<{ servers: ServerInfo[]; error: string | null }> {
  try {
    const { servers } = await pageOfServers(1, 100);
    return { servers, error: null };
  } catch {
    return { servers: [], error: '服务目录暂不可用，请稍后重试。' };
  }
}
