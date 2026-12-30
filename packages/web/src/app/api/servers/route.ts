import { pageOfServers } from '@/lib/server-directory';
import {
  isPreviewDirectoryEnabled,
  pageOfPreviewServers,
  previewDirectoryHeaders,
  previewDirectoryUnavailableResponse,
} from '@/lib/preview-directory';
import { supabaseErrorResponse } from '@/lib/supabase';
import { type NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const page = Number(q.get('page') ?? 1);
  const pageSize = Number(q.get('pageSize') ?? 10);
  const keywords = q.get('keywords')?.trim();
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(pageSize) ||
      pageSize < 1 || pageSize > 1000 || !Number.isSafeInteger(page * pageSize) ||
      (keywords?.length ?? 0) > 128) {
    return NextResponse.json({ code: 400, message: '查询参数无效' }, { status: 400 });
  }
  if (isPreviewDirectoryEnabled()) {
    try {
      const { servers, total } = pageOfPreviewServers(page, pageSize, keywords);
      return NextResponse.json({
        code: 0, message: 'success', data: servers, pagination: { total, page, pageSize }
      }, { headers: previewDirectoryHeaders });
    } catch {
      return previewDirectoryUnavailableResponse();
    }
  }

  try {
    const { servers, total } = await pageOfServers(page, pageSize, keywords);
    return NextResponse.json({
      code: 0, message: 'success', data: servers, pagination: { total, page, pageSize }
    }, { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600' } });
  } catch (error) {
    return supabaseErrorResponse(error);
  }
}
