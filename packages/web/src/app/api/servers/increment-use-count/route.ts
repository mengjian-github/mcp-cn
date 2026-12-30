import { workerDirectory, increment } from '@/lib/worker-directory';
import { getSupabaseAdmin, supabaseErrorResponse } from '@/lib/supabase';
import { isPreviewDirectoryEnabled, previewDirectoryHeaders } from '@/lib/preview-directory';
import { NextRequest, NextResponse } from 'next/server';

/**
 * 增加服务器使用次数
 */
export async function POST(request: NextRequest) {
  if (isPreviewDirectoryEnabled()) {
    return NextResponse.json(
      { code: 403, message: '预览目录为只读，不能修改使用次数。' },
      { status: 403, headers: previewDirectoryHeaders },
    );
  }

  try {
    const body = await request.json();
    const { qualifiedName } = body;

    if (!qualifiedName) {
      return NextResponse.json(
        {
          code: 400,
          message: '缺少必要参数: qualifiedName'
        },
        { status: 400 }
      );
    }

    // 使用 Supabase 更新使用次数 - 先获取当前值，然后增加1
    const db = workerDirectory();
    if (db) {
      if (typeof qualifiedName !== 'string') return NextResponse.json({ code: 400 }, { status: 400 });
      if (!await increment(db, qualifiedName)) {
        return NextResponse.json({ code: 404 }, { status: 404 });
      }
    } else {
      const supabaseAdmin = getSupabaseAdmin();
      const { data: currentServer, error: fetchError, status: fetchStatus } = await supabaseAdmin
        .from('mcp_servers')
        .select('use_count')
        .eq('qualified_name', qualifiedName)
        .single();

      if (fetchError) {
        if (fetchError.code === 'PGRST116') {
          return NextResponse.json(
            {
              code: 404,
              message: '服务器不存在'
            },
            { status: 404 }
          );
        }
        return supabaseErrorResponse(fetchError, fetchStatus, '获取服务器信息失败');
      }

      const { error, status } = await supabaseAdmin
        .from('mcp_servers')
        .update({
          use_count: (currentServer.use_count || 0) + 1,
          updated_at: new Date().toISOString()
        })
        .eq('qualified_name', qualifiedName);

      if (error || status === 0 || status >= 500) {
        return supabaseErrorResponse(error, status, '更新使用次数失败');
      }
    }
    const successResponse = NextResponse.json({
      code: 0,
      message: 'success'
    });

    // 设置缓存控制头
    successResponse.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    successResponse.headers.set('Pragma', 'no-cache');
    successResponse.headers.set('Expires', '0');

    return successResponse;
  } catch (error) {
    return supabaseErrorResponse(error);
  }
}
