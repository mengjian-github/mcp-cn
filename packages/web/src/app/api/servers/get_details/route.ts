import { workerDirectory, getEntry } from '@/lib/worker-directory';
import { getSupabase, supabaseErrorResponse } from '@/lib/supabase';
import { GetMcpServerResponse } from '@/types/server';
import { NextRequest, NextResponse } from 'next/server';
/**
 * 获取服务器详情
 * 复制自McpServerService的getMcpServerDetails函数
 */
export async function GET(
  request: NextRequest,
) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const serverId = searchParams.get('serverId') || '';
    const qualifiedName = searchParams.get('qualifiedName') || '';

    // 查询supabase
    const { data, error, status } = await getDetailsConditional({ serverId, qualifiedName });

    if (error) {
      if (error.code === 'PGRST116') { // not found
        const notFoundResponse = NextResponse.json(
          {
            code: 404,
            message: '服务器不存在'
          },
          { status: 404 }
        );
        
        // 404响应也不缓存
        notFoundResponse.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
        notFoundResponse.headers.set('Pragma', 'no-cache');
        notFoundResponse.headers.set('Expires', '0');
        
        return notFoundResponse;
      }
      return supabaseErrorResponse(error, status);
    }

    // Some imported records have truncated connection JSON. Preserve the detail
    // without deriving install commands from an unreadable configuration.
    let connections: unknown;
    try {
      connections = JSON.parse(data.connections || '[]');
    } catch {
      connections = null;
    }
    const response: GetMcpServerResponse = {
      code: 0,
      message: 'success',
      data: {
        ...data,
        connections: Array.isArray(connections) ? connections : [],
        ...(!Array.isArray(connections) && { connectionsUnavailable: true }),
      }
    };

    const nextResponse = NextResponse.json(response);
    
    // 设置缓存控制头
    nextResponse.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    nextResponse.headers.set('Pragma', 'no-cache');
    nextResponse.headers.set('Expires', '0');
    
    return nextResponse;
  } catch (error) {
    return supabaseErrorResponse(error);
  }
}

/**
 * 根据条件查询服务器详情
 * @param params 查询参数
 * @param params.serverId 服务器ID
 * @param params.qualifiedName 服务器Qualified Name
 * @returns 服务器详情
 */
const getDetailsConditional = async (params: { serverId: string, qualifiedName: string }) => {
  const { serverId, qualifiedName } = params;
  const db = workerDirectory();
  if (db) return getEntry(db, qualifiedName, serverId);
  const supabase = getSupabase();
  if (qualifiedName) {
    return await supabase
      .from('mcp_servers')
      .select('*')
      .eq('qualified_name', qualifiedName)
      .single();
  } 
  return await supabase
    .from('mcp_servers')
    .select('*')
    .eq('server_id', serverId)
    .single();
}