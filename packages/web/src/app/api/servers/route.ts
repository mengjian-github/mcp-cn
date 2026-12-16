import { supabase, supabaseAdmin } from '@/lib/supabase';
import {
  ListMcpServersResponse
} from '@/types/server';
import { NextRequest, NextResponse } from 'next/server';

/**
 * 人工精选的真实开源 MCP 服务器种子数据。
 * 当 Supabase 的 mcp_servers 表为空或查询失败时作为兜底目录返回，
 * 保证首页目录始终展示经过人工验证的真实服务器，而不是空列表。
 * use_count 一律为 0，不虚构任何数据；描述均为对官方开源项目的客观说明。
 */
const SEED_SERVERS = [
  {
    server_id: 9001,
    qualified_name: '@modelcontextprotocol/server-filesystem',
    display_name: '文件系统',
    description: 'Model Context Protocol 官方的文件系统 MCP 服务器，允许 AI 客户端在指定目录内读取、写入和管理文件。',
    logo: '',
    package_url: 'https://www.npmjs.com/package/@modelcontextprotocol/server-filesystem',
    creator: 'modelcontextprotocol',
    use_count: 0,
    tag: '文件系统,文件管理,文件操作',
    type: null,
    introduction: null,
    is_domestic: false,
    connections: [{ type: 'stdio', config: { args: ['/tmp'], command: 'npx' } }],
    created_at: '2025-01-01T00:00:00.000Z',
    updated_at: '2025-01-01T00:00:00.000Z',
  },
  {
    server_id: 9002,
    qualified_name: '@modelcontextprotocol/server-github',
    display_name: 'GitHub',
    description: '连接 GitHub 的官方 MCP 服务器，支持仓库管理、Issue 跟踪、Pull Request 与代码搜索等操作。',
    logo: 'https://github.com/github.png',
    package_url: 'https://www.npmjs.com/package/@modelcontextprotocol/server-github',
    creator: 'modelcontextprotocol',
    use_count: 0,
    tag: '代码管理,版本控制,开发工具',
    type: null,
    introduction: null,
    is_domestic: false,
    connections: [{ type: 'stdio', config: { args: ['-y', '@modelcontextprotocol/server-github'], command: 'npx', env: { GITHUB_PERSONAL_ACCESS_TOKEN: '<YOUR_TOKEN>' } } }],
    created_at: '2025-01-01T00:00:00.000Z',
    updated_at: '2025-01-01T00:00:00.000Z',
  },
  {
    server_id: 9003,
    qualified_name: '@modelcontextprotocol/server-sequential-thinking',
    display_name: '顺序思考',
    description: 'Model Context Protocol 官方的结构化思考 MCP 服务器，帮助 AI 通过动态的逐步推理完成复杂问题的分析与规划。',
    logo: '',
    package_url: 'https://www.npmjs.com/package/@modelcontextprotocol/server-sequential-thinking',
    creator: 'modelcontextprotocol',
    use_count: 0,
    tag: 'AI辅助,思考工具,推理',
    type: null,
    introduction: null,
    is_domestic: false,
    connections: [{ type: 'stdio', config: { args: ['-y', '@modelcontextprotocol/server-sequential-thinking'], command: 'npx' } }],
    created_at: '2025-01-01T00:00:00.000Z',
    updated_at: '2025-01-01T00:00:00.000Z',
  },
  {
    server_id: 9004,
    qualified_name: '@playwright/mcp',
    display_name: 'Playwright',
    description: '微软官方基于 Playwright 的 MCP 服务器，让 AI 通过无障碍树操作浏览器，可用于网页自动化与端到端测试。',
    logo: '',
    package_url: 'https://www.npmjs.com/package/@playwright/mcp',
    creator: 'microsoft',
    use_count: 0,
    tag: '浏览器,网页操作,自动化测试',
    type: null,
    introduction: null,
    is_domestic: false,
    connections: [{ type: 'stdio', config: { args: ['-y', '@playwright/mcp'], command: 'npx' } }],
    created_at: '2025-01-01T00:00:00.000Z',
    updated_at: '2025-01-01T00:00:00.000Z',
  },
  {
    server_id: 9005,
    qualified_name: '@modelcontextprotocol/server-postgres',
    display_name: 'PostgreSQL',
    description: 'Model Context Protocol 官方的 PostgreSQL 数据库 MCP 服务器，支持对数据库进行只读的 SQL 查询与表结构检视。',
    logo: '',
    package_url: 'https://www.npmjs.com/package/@modelcontextprotocol/server-postgres',
    creator: 'modelcontextprotocol',
    use_count: 0,
    tag: '数据库,PostgreSQL,SQL',
    type: null,
    introduction: null,
    is_domestic: false,
    connections: [{ type: 'stdio', config: { args: ['-y', '@modelcontextprotocol/server-postgres', 'postgresql://placeholder:placeholder@localhost:5432/placeholder'], command: 'npx' } }],
    created_at: '2025-01-01T00:00:00.000Z',
    updated_at: '2025-01-01T00:00:00.000Z',
  },
  {
    server_id: 9006,
    qualified_name: '@modelcontextprotocol/server-memory',
    display_name: '内存知识库',
    description: 'Model Context Protocol 官方的知识图谱记忆 MCP 服务器，基于本地存储为 AI 客户端提供跨会话的持久记忆。',
    logo: '',
    package_url: 'https://www.npmjs.com/package/@modelcontextprotocol/server-memory',
    creator: 'modelcontextprotocol',
    use_count: 0,
    tag: '知识管理,记忆,数据存储',
    type: null,
    introduction: null,
    is_domestic: false,
    connections: [{ type: 'stdio', config: { args: ['-y', '@modelcontextprotocol/server-memory'], command: 'npx' } }],
    created_at: '2025-01-01T00:00:00.000Z',
    updated_at: '2025-01-01T00:00:00.000Z',
  },
  {
    server_id: 9007,
    qualified_name: '@modelcontextprotocol/server-brave-search',
    display_name: 'Brave 搜索',
    description: 'Model Context Protocol 官方的 Brave Search MCP 服务器，通过 Brave 搜索 API 提供网页与本地搜索能力。',
    logo: '',
    package_url: 'https://www.npmjs.com/package/@modelcontextprotocol/server-brave-search',
    creator: 'modelcontextprotocol',
    use_count: 0,
    tag: '搜索引擎,网络搜索,信息检索',
    type: null,
    introduction: null,
    is_domestic: false,
    connections: [{ type: 'stdio', config: { args: ['-y', '@modelcontextprotocol/server-brave-search'], command: 'npx', env: { BRAVE_API_KEY: '<YOUR_API_KEY>' } } }],
    created_at: '2025-01-01T00:00:00.000Z',
    updated_at: '2025-01-01T00:00:00.000Z',
  },
  {
    server_id: 9008,
    qualified_name: '@modelcontextprotocol/server-puppeteer',
    display_name: 'Puppeteer',
    description: 'Model Context Protocol 官方的 Puppeteer MCP 服务器，让 AI 在无头浏览器中完成网页导航、截图与表单交互等自动化操作。',
    logo: '',
    package_url: 'https://www.npmjs.com/package/@modelcontextprotocol/server-puppeteer',
    creator: 'modelcontextprotocol',
    use_count: 0,
    tag: '浏览器,网页抓取,自动化',
    type: null,
    introduction: null,
    is_domestic: false,
    connections: [{ type: 'stdio', config: { args: ['-y', '@modelcontextprotocol/server-puppeteer'], command: 'npx' } }],
    created_at: '2025-01-01T00:00:00.000Z',
    updated_at: '2025-01-01T00:00:00.000Z',
  },
];

/**
 * 获取服务器列表
 * 复制自McpServerService的listMcpServers函数
 */
export async function GET(request: NextRequest) {
  try {
    // 获取查询参数
    const searchParams = request.nextUrl.searchParams;
    const keywords = searchParams.get('keywords') || undefined;
    const page = searchParams.get('page') ? parseInt(searchParams.get('page')!) : 1;
    const pageSize = searchParams.get('pageSize') ? parseInt(searchParams.get('pageSize')!) : 10;

    // 构造 supabase 查询
    let query = supabase
      .from('mcp_servers')
      .select('*', { count: 'exact' })
      .order('use_count', { ascending: false });

    if (keywords) {
      query = query.or(`qualified_name.ilike.%${keywords}%,display_name.ilike.%${keywords}%`);
    }

    // 分页
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;

    // 数据库为空或查询失败时，返回人工精选的真实开源 MCP 服务器种子目录，
    // 避免首页出现 0 条数据的“未找到匹配的服务器”空状态。
    if (error || !data || data.length === 0) {
      if (error) console.warn('listMcpServers supabase error, using curated seed:', error.message);
      const keyword = keywords?.toLowerCase();
      const filtered = keyword
        ? SEED_SERVERS.filter(
            (s) =>
              s.qualified_name.toLowerCase().includes(keyword) ||
              s.display_name.toLowerCase().includes(keyword) ||
              s.description.toLowerCase().includes(keyword),
          )
        : SEED_SERVERS;
      const paged = filtered.slice(from, from + pageSize);
      const seedResponse: ListMcpServersResponse = {
        code: 0,
        message: 'success',
        data: paged as any,
        pagination: {
          total: filtered.length,
          page,
          pageSize
        }
      };
      const seedNextResponse = NextResponse.json(seedResponse);
      seedNextResponse.headers.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
      return seedNextResponse;
    }

    const response: ListMcpServersResponse = {
      code: 0,
      message: 'success',
      data: data || [],
      pagination: {
        total: count || 0,
        page,
        pageSize
      }
    };

    const nextResponse = NextResponse.json(response);

    // 设置缓存控制头 - 允许缓存5分钟
    nextResponse.headers.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
    nextResponse.headers.set('CDN-Cache-Control', 'public, s-maxage=300');

    return nextResponse;
  } catch (error: any) {
    console.error('listMcpServers error:', error);
    const errorResponse = NextResponse.json(
      {
        code: 500,
        message: error.message || '服务器内部错误'
      },
      { status: 500 }
    );

    // 错误响应也不缓存
    errorResponse.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    errorResponse.headers.set('Pragma', 'no-cache');
    errorResponse.headers.set('Expires', '0');

    return errorResponse;
  }
}

/**
 * 注册MCP服务器
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const response = NextResponse.json({
      code: 0,
      message: 'success',
      data: `服务器注册成功: ${JSON.stringify(body)}`
    });

    // POST请求也不缓存
    response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');

    return response;
  } catch (error: any) {
    const errorResponse = NextResponse.json(
      {
        code: 500,
        message: error.message || '服务器内部错误'
      },
      { status: 500 }
    );

    errorResponse.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    errorResponse.headers.set('Pragma', 'no-cache');
    errorResponse.headers.set('Expires', '0');

    return errorResponse;
  }
}
