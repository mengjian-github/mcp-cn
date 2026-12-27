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
    if (!/^[1-9][0-9]{0,14}$/.test(serverId)) {
      return NextResponse.json({ code: 400 }, { headers, status: 400 });
    }
    const db = workerDirectory();
    const { data, error, status } = db ? await getTools(db, serverId) : await getSupabase()
      .from('mcp_server_metainfo')
      .select('*')
      .eq('server_id', serverId)
      .maybeSingle();

    if (error || status === 0 || status >= 500) {
      return toolsError(error, status);
    }

    // A partial import can have a healthy service but no usable tool schema.
    // Never expose the malformed source or let it take down the details page.
    const incomplete = () => NextResponse.json({
      code: 0, message: '工具资料不完整', data: { tools: [], availability: 'incomplete' }
    }, { headers });
    if (data === null || data.tools == null || data.tools === '') {
      return NextResponse.json({
        code: 0, message: '暂无工具说明', data: { tools: [], availability: 'missing' }
      }, { headers });
    }
    let tools: unknown = data.tools;
    if (typeof tools === 'string') {
      try { tools = JSON.parse(tools); } catch { return incomplete(); }
    }
    if (!Array.isArray(tools) || !tools.every(tool =>
      typeof tool?.name === 'string' && tool.name.trim() &&
      (tool.description == null || typeof tool.description === 'string') &&
      (tool.translation == null || typeof tool.translation === 'string')
    )) return incomplete();

    return NextResponse.json({
      code: 0, message: 'success', data: { ...data, tools, availability: 'available' }
    }, { headers });
  } catch (error) {
    return toolsError(error);
  }
}
