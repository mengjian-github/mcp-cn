import { supabase } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

const headers = {
  'Cache-Control': 'no-cache, no-store, must-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

function toolsError() {
  return NextResponse.json(
    { code: 500, message: '工具加载失败，请稍后重试。' },
    { status: 500, headers }
  );
}

/** 获取服务器工具列表 */
export async function GET(request: NextRequest) {
  try {
    const serverId = request.nextUrl.searchParams.get('serverId') || '';
    const { data, error } = await supabase
      .from('mcp_server_metainfo')
      .select('*')
      .eq('server_id', serverId)
      .maybeSingle();

    if (error) {
      return toolsError();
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
  } catch {
    return toolsError();
  }
}
