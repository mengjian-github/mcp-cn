import { workerDirectory, getTools } from '@/lib/worker-directory';
import { getSupabase, supabaseErrorResponse } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

const headers = {
  'Cache-Control': 'no-cache, no-store, must-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

function toolsError(error?: unknown, status?: number) {
  return supabaseErrorResponse(error, status, '工具加载失败，请稍后重试。');
}

/** 获取服务器工具列表 */
export async function GET(request: NextRequest) {
  try {
    const serverId = request.nextUrl.searchParams.get('serverId') || '';
    const db = workerDirectory();
    const { data, error, status } = db ? await getTools(db, serverId) : await getSupabase()
      .from('mcp_server_metainfo')
      .select('*')
      .eq('server_id', serverId)
      .maybeSingle();

    if (error || status === 0 || status >= 500) {
      return toolsError(error, status);
    }

    // maybeSingle 仅在没有匹配记录时返回无错误的 null，多条记录仍报错。
    if (data === null) {
      return NextResponse.json(
        { code: 0, message: 'success', data: { tools: [] } },
        { headers }
      );
    }

    if (typeof data !== 'object' || Array.isArray(data)) {
      return toolsError();
    }

    const rawTools: unknown = data.tools;
    let tools: unknown = rawTools;
    if (rawTools === null || rawTools === '') {
      tools = [];
    } else if (typeof rawTools === 'string') {
      tools = JSON.parse(rawTools);
    }

    if (
      !Array.isArray(tools) ||
      !tools.every(
        (tool) =>
          typeof tool?.name === 'string' &&
          tool.name.trim().length > 0 &&
          (tool.description == null || typeof tool.description === 'string') &&
          (tool.translation == null || typeof tool.translation === 'string')
      )
    ) {
      return toolsError();
    }

    return NextResponse.json(
      { code: 0, message: 'success', data: { ...data, tools } },
      { headers }
    );
  } catch (error) {
    return toolsError(error);
  }
}
