import { getCloudflareContext } from '@opennextjs/cloudflare';
import type { McpServerModel } from '@/types/server';

interface Statement {
  bind(...params: (string | number)[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
}
interface Directory { prepare(sql: string): Statement }

// OpenNext installs a request-scoped context. Never switch stores on a binding failure.
export function workerDirectory(): Directory | undefined {
  if (!Reflect.has(globalThis, Symbol.for('__cloudflare-context__')) &&
      globalThis.navigator?.userAgent !== 'Cloudflare-Workers') return;
  const { env } = getCloudflareContext();
  const { DB } = env as { DB?: Directory };
  if (!DB?.prepare) throw new Error('Database unavailable');
  return DB;
}

export async function listDirectory(db: Directory, keywords: string | undefined, page: number, size: number) {
  const where = keywords ? 'WHERE instr(lower(qualified_name), lower(?)) OR instr(lower(display_name), lower(?))' : '';
  const args = keywords ? [keywords, keywords] : [];
  const count = db.prepare(`SELECT COUNT(*) AS total FROM mcp_servers ${where}`);
  const row = await (keywords ? count.bind(...args) : count).first<{ total: number }>();
  if (!row) throw new Error('Database unavailable');
  const { results } = await db.prepare(
    `SELECT * FROM mcp_servers ${where} ORDER BY use_count DESC, server_id ASC LIMIT ? OFFSET ?`
  ).bind(...args, size, (page - 1) * size).all<McpServerModel>();
  return { data: results, count: row.total, status: 200, error: null };
}

export async function getEntry(db: Directory, name: string, id: string) {
  const query = name
    ? db.prepare('SELECT * FROM mcp_servers WHERE qualified_name = ?').bind(name)
    : db.prepare('SELECT * FROM mcp_servers WHERE server_id = ?').bind(id);
  const data = await query.first<McpServerModel>();
  return data ? { data, status: 200, error: null }
    : { data: null, status: 404, error: { code: 'PGRST116' } };
}

export async function getTools(db: Directory, id: string) {
  const data = await db.prepare('SELECT * FROM mcp_server_metainfo WHERE server_id = ?')
    .bind(id).first<{ tools: unknown }>();
  return { data, error: null, status: 200 };
}

export async function increment(db: Directory, name: string) {
  const result = await db.prepare(
    "UPDATE mcp_servers SET use_count = COALESCE(use_count, 0) + 1, updated_at = datetime('now') WHERE qualified_name = ?"
  ).bind(name).run();
  return result.meta.changes > 0;
}
