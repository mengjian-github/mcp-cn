import { getServerDetail } from '@/app/server/[id]/data';
import { GetMcpServerResponse } from '@/types/server';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseErrorResponse } from '@/lib/supabase';
import {
  getPreviewServer,
  isPreviewDirectoryEnabled,
  previewDirectoryHeaders,
  previewDirectoryUnavailableResponse,
} from '@/lib/preview-directory';
/**
 * 获取服务器详情（复用详情页 SSR 的共享服务端查询）
 */
export async function GET(
  request: NextRequest,
) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const serverId = searchParams.get('serverId') || '';
    const qualifiedName = searchParams.get('qualifiedName') || '';

    if (!qualifiedName && !/^[1-9][0-9]{0,14}$/.test(serverId)) {
      return NextResponse.json({ code: 400 }, { status: 400 });
    }

    if (isPreviewDirectoryEnabled()) {
      try {
        const previewServer = getPreviewServer({ serverId, qualifiedName });
        if (!previewServer) {
          return NextResponse.json(
            { code: 404, message: '服务器不存在' },
            { status: 404, headers: previewDirectoryHeaders },
          );
        }
        const previewResponse: GetMcpServerResponse = {
          code: 0,
          message: 'success',
          data: previewServer as unknown as GetMcpServerResponse['data'],
        };
        return NextResponse.json(previewResponse, { headers: previewDirectoryHeaders });
      } catch {
        return previewDirectoryUnavailableResponse();
      }
    }

    const { server, unavailable } = await getServerDetail({ serverId, qualifiedName });

    if (!server) {
      if (unavailable) {
        return supabaseErrorResponse(new Error('数据服务暂不可用'), 503);
      }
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

    const response: GetMcpServerResponse = {
      code: 0,
      message: 'success',
      // server is the same persisted row (plus computed connections) that the
      // detail contract describes; cast at the API boundary because the shared
      // helper returns the narrower ServerInfo view used by the detail page.
      data: server as unknown as GetMcpServerResponse['data']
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
