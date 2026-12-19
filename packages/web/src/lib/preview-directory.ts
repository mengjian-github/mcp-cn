import type { ListMcpServersResponse, McpServerModel } from '@/types/server';
import { NextResponse } from 'next/server';

// Explicit build-time opt-in shared by the candidate client and server.
// Never infer preview mode from a hostname, request parameter or missing secrets.
export const isDirectoryPreview = process.env.NEXT_PUBLIC_DIRECTORY_PREVIEW === '1';

const headers = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-MCP-Directory-Preview': '1',
};

// Exact scoped identifiers from scripts/mcp-servers.json at 590e583fc07b.
// Only use entries without remote images or environment configuration.
const packages = [
  '@modelcontextprotocol/server-filesystem',
  '@modelcontextprotocol/server-memory',
  '@modelcontextprotocol/server-sequential-thinking',
] as const;

let fixtures: readonly McpServerModel[] | undefined;

async function readFixtures(): Promise<readonly McpServerModel[]> {
  if (!isDirectoryPreview) throw new Error('未启用目录预览');
  if (fixtures) return fixtures;

  // Import data only, never the npm importer (which performs network reads and writes).
  const { default: listings } = await import('../../scripts/mcp-servers.json');
  const loadedAt = new Date().toISOString();
  const rows = packages.map((qualified_name): McpServerModel => {
    const package_url = `https://www.npmjs.com/package/${qualified_name}`;
    const index = listings.findIndex((entry) => entry.npm_url === package_url);
    const entry = listings[index];
    if (!entry || entry.logo || entry.env || !entry.display_name || !entry.description) {
      throw new Error('目录预览数据缺失或不受支持');
    }

    // Negative source-row IDs and timestamps belong to this in-memory snapshot,
    // not the live database. Preserve the npm scope in both package fields.
    // The manifest has no author metadata: use the importer's unknown-author
    // fallback rather than treating an npm scope as a verified author name.
    return {
      server_id: -(index + 1),
      qualified_name,
      package_url,
      display_name: entry.display_name,
      description: entry.description,
      tag: entry.tag,
      creator: '未知',
      repository_id: '',
      logo: '',
      introduction: null,
      type: 3,
      use_count: 0,
      created_at: loadedAt,
      updated_at: loadedAt,
      connections: JSON.stringify([{
        type: 'stdio',
        config: { command: 'npx', args: ['-y', qualified_name, ...(entry.args ?? [])] },
      }]),
    };
  });
  fixtures = rows;
  return rows;
}

export async function previewServerList(
  keywords: string | undefined,
  page: number,
  pageSize: number,
) {
  const offset = (page - 1) * pageSize;
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(pageSize) ||
      pageSize < 1 || !Number.isSafeInteger(offset + pageSize)) {
    return NextResponse.json({ code: 400, message: '分页参数无效' }, { status: 400, headers });
  }

  const term = keywords?.toLowerCase() ?? '';
  const matches = (await readFixtures())
    .filter((row) => row.qualified_name.toLowerCase().includes(term) ||
      row.display_name.toLowerCase().includes(term))
    .sort((a, b) => b.use_count - a.use_count);
  const response: ListMcpServersResponse = {
    code: 0,
    message: 'success',
    data: matches.slice(offset, offset + pageSize),
    pagination: { total: matches.length, page, pageSize },
  };
  return NextResponse.json(response, { headers });
}

export async function previewServerDetails(serverId: string, qualifiedName: string) {
  const row = (await readFixtures()).find((entry) => qualifiedName
    ? entry.qualified_name === qualifiedName
    : String(entry.server_id) === serverId);
  if (!row) {
    return NextResponse.json({ code: 404, message: '服务器不存在' }, { status: 404, headers });
  }
  return NextResponse.json({
    code: 0,
    message: 'success',
    data: { ...row, connections: JSON.parse(row.connections) },
  }, { headers });
}

export function denyPreviewWrite(allow: string) {
  return NextResponse.json(
    { code: 405, message: '目录预览仅支持只读访问' },
    { status: 405, headers: { ...headers, Allow: allow } },
  );
}
