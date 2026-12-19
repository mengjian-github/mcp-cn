import { serverInfoSchema, serverToolSchema } from '@/schema/servers';
import type { ServerInfo, ServerTool } from '@/schema/servers';
import { requirePreviewIdentity } from './mode';

const timestamp = '2025-01-01T00:00:00.000Z';
const filesystemPackage = '@modelcontextprotocol/server-filesystem';

interface DirectoryEntry {
  id: number;
  name: string;
  packageName: string;
  creator: string;
  description: string;
  tags: string;
  domestic: boolean;
  uses: number;
  tools: ServerTool[];
}

// This is a closed dataset, not a cache of production responses. No remote
// logos, embedded guides, credentials, user data or executable requests.
const directory: readonly DirectoryEntry[] = [
  {
    id: 1,
    name: '文件系统（Filesystem）',
    packageName: filesystemPackage,
    creator: 'modelcontextprotocol',
    description: '文件操作：在授权目录内列出文件、搜索文件名和读取文本内容。',
    tags: '文件操作,文件系统,文件管理',
    domestic: false,
    uses: 640,
    tools: [
      { name: 'list_directory', description: '列出指定目录中的文件和子目录。' },
      { name: 'read_text_file', description: '读取授权目录内的文本文件。' },
      { name: 'search_files', description: '按指定模式查找文件。' },
    ],
  },
  {
    id: 2,
    name: '顺序思考',
    packageName: '@modelcontextprotocol/server-sequential-thinking',
    creator: 'modelcontextprotocol',
    description: '辅助分解复杂问题、梳理推理步骤的 AI工具。',
    tags: 'AI工具,思考工具,推理',
    domestic: false,
    uses: 420,
    tools: [{ name: 'sequentialthinking', description: '分步骤整理思考过程。' }],
  },
  {
    id: 3,
    name: '高德地图',
    packageName: '@amap/amap-maps-mcp-server',
    creator: 'amap',
    description: '提供地点检索和路线规划的地图导航服务。',
    tags: '地图,导航,位置服务',
    domestic: true,
    uses: 310,
    tools: [{ name: 'maps_geo', description: '根据地址查询地理坐标。' }],
  },
  {
    id: 4,
    name: 'PostgreSQL',
    packageName: '@modelcontextprotocol/server-postgres',
    creator: 'modelcontextprotocol',
    description: '查看数据库结构和查询关系型数据。',
    tags: '数据库,数据管理,SQL',
    domestic: false,
    uses: 180,
    tools: [{ name: 'query', description: '查看只读查询的工具说明。' }],
  },
  {
    id: 5,
    name: 'Playwright',
    packageName: '@playwright/mcp',
    creator: 'playwright',
    description: '浏览器自动化测试工具，可用于查看网页结构和网络请求。',
    tags: '自动化测试,浏览器,网页操作',
    domestic: false,
    uses: 90,
    tools: [{ name: 'browser_snapshot', description: '查看网页的可访问性快照说明。' }],
  },
];

function toServer(entry: DirectoryEntry): ServerInfo {
  return serverInfoSchema.parse({
    server_id: entry.id,
    qualified_name: entry.packageName,
    display_name: entry.name,
    creator: entry.creator,
    description: entry.description,
    package_url: `https://www.npmjs.com/package/${entry.packageName}`,
    tag: entry.tags,
    is_domestic: entry.domestic,
    type: 1,
    logo: '',
    introduction: null,
    use_count: entry.uses,
    created_at: timestamp,
    updated_at: timestamp,
    connections: [{
      type: 'stdio',
      config: { command: 'npx', args: ['-y', entry.packageName], env: {} },
    }],
  });
}

export function previewServers(keywords = ''): ServerInfo[] {
  requirePreviewIdentity();
  const term = keywords.trim().toLowerCase();
  return directory.map(toServer).filter((item) =>
    [item.qualified_name, item.display_name, item.description, item.tag ?? '']
      .some((field) => field.toLowerCase().includes(term)),
  );
}

export function previewServer(serverId: string, qualifiedName = ''): ServerInfo | undefined {
  requirePreviewIdentity();
  if (!serverId && !qualifiedName) return undefined;
  const entry = directory.find((item) =>
    (!serverId || String(item.id) === serverId) &&
    (!qualifiedName || item.packageName === qualifiedName),
  );
  return entry ? toServer(entry) : undefined;
}

export function previewTools(serverId: string, qualifiedName = '') {
  const server = previewServer(serverId, qualifiedName);
  if (!server) return undefined;
  const entry = directory.find((item) => item.id === server.server_id);
  if (!entry) return undefined;
  return {
    id: entry.id,
    server_id: entry.id,
    qualified_name: entry.packageName,
    tools: serverToolSchema.array().parse(entry.tools),
  };
}

/** Validate the actual provider before advertising this dataset to preflight. */
export function assertPreviewFixtures(): void {
  const servers = previewServers();
  const matches = previewServers('文件操作');
  if (servers.length !== 5 || new Set(servers.map((item) => item.server_id)).size !== servers.length ||
      matches.length !== 1 || matches[0].qualified_name !== filesystemPackage ||
      matches[0].package_url !== `https://www.npmjs.com/package/${filesystemPackage}`) {
    throw new Error('隔离预览目录不完整');
  }
  for (const item of servers) {
    if (!previewTools(String(item.server_id), item.qualified_name)?.tools.length) {
      throw new Error('隔离预览工具数据不完整');
    }
  }
}
