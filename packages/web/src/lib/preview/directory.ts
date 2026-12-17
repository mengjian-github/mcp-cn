import type { ServerInfo, ServerTool } from '@/schema/servers';
import type { McpServerModel, ListMcpServersResponse } from '@/types/server';

export const fixtureDate = '2025-01-01T00:00:00.000Z';

type DirectoryServer = ServerInfo & Pick<McpServerModel, 'repository_id'> & {
  introduction: null;
};

interface Fixture {
  server: DirectoryServer;
  tools: ServerTool[];
}

// 每次读取生成独立对象，不把浏览器状态或请求修改保留到下一次读取。
// 不提供可执行的安装命令、远程图片、第三方指南或真实账户信息。
function directory(): Fixture[] {
  const common = {
    created_at: fixtureDate,
    updated_at: fixtureDate,
    creator: '本地预览',
    logo: '',
    package_url: '',
    repository_id: '',
    introduction: null,
    connections: [],
    type: null,
    use_count: 0,
  };

  return [
    {
      server: {
        ...common,
        server_id: 91001,
        qualified_name: 'preview-filesystem',
        display_name: '文件系统（本地示例）',
        description: '文件操作示例：读取获准测试目录中的文本文件。',
        tag: '文件操作',
        is_domestic: false,
      },
      tools: [
        { name: 'read_text_file', description: '读取指定测试文件的文本内容。' },
        { name: 'list_directory', description: '列出获准测试目录中的文件。' },
      ],
    },
    {
      server: {
        ...common,
        server_id: 91002,
        qualified_name: 'preview-file-info',
        display_name: '文件信息（本地示例）',
        description: '文件操作示例：查看测试文件的大小和类型。',
        tag: '文件操作',
        is_domestic: true,
      },
      tools: [
        { name: 'get_file_info', description: '查看指定测试文件的基本信息。' },
      ],
    },
    {
      server: {
        ...common,
        server_id: 91003,
        qualified_name: 'preview-time',
        display_name: '时区换算（本地示例）',
        description: '时间工具示例：在两个时区之间换算指定时间。',
        tag: '时间工具',
        is_domestic: true,
      },
      tools: [
        { name: 'convert_time', description: '换算指定时间在另一时区的表示。' },
      ],
    },
  ];
}

export function previewServers(): DirectoryServer[] {
  return directory().map(({ server }) => server);
}

export function previewEntry(serverId: string, qualifiedName = ''): Fixture | undefined {
  if (!serverId && !qualifiedName) return undefined;
  return directory().find(({ server }) =>
    (!serverId || String(server.server_id) === serverId) &&
    (!qualifiedName || server.qualified_name === qualifiedName),
  );
}

export function previewList(params: URLSearchParams): ListMcpServersResponse | null {
  const page = Number(params.get('page') ?? 1);
  const pageSize = Number(params.get('pageSize') ?? 10);
  if (!Number.isSafeInteger(page) || !Number.isSafeInteger(pageSize) ||
      page < 1 || pageSize < 1 || !Number.isSafeInteger(page * pageSize)) {
    return null;
  }

  const keywords = params.get('keywords')?.trim().toLowerCase() || '';
  const category = params.get('category') || params.get('tag');
  const matches = previewServers().filter((server) => {
    const tags = server.tag?.split(',').map((tag) => tag.trim()) ?? [];
    return (!category || tags.includes(category)) &&
      (!keywords || [server.qualified_name, server.display_name, ...tags]
        .some((value) => value.toLowerCase().includes(keywords)));
  });
  const start = (page - 1) * pageSize;
  return {
    code: 0,
    message: 'success',
    // 列表接口保持数据库模型中的 JSON 字符串，详情和页面使用解析后的数组。
    data: matches.slice(start, start + pageSize).map((server) => ({
      ...server,
      connections: JSON.stringify(server.connections),
    })),
    pagination: { total: matches.length, page, pageSize },
  };
}
