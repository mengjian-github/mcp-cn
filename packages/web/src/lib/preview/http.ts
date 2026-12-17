import { NextResponse } from 'next/server';
import { previewEntry, previewList } from './directory';

export const previewHeaders = {
  'Cache-Control': 'private, no-store, max-age=0, must-revalidate',
  'CDN-Cache-Control': 'no-store',
  'X-Directory-Source': 'preview-fixtures',
};

export function previewJson(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: previewHeaders });
}

export function rejectPreviewWrite() {
  return previewJson({ code: 403, message: '预览环境只读，禁止写入' }, 403);
}

export function previewListResponse(params: URLSearchParams) {
  const result = previewList(params);
  return result
    ? previewJson(result)
    : previewJson({ code: 400, message: '分页参数无效' }, 400);
}

export function previewEntryResponse(params: URLSearchParams, kind: 'details' | 'tools') {
  const entry = previewEntry(params.get('serverId') || '', params.get('qualifiedName') || '');
  if (!entry) {
    return previewJson({ code: 404, message: '未找到本地示例服务' }, 404);
  }
  const { server, tools } = entry;
  const data = kind === 'details' ? server : {
    id: server.server_id,
    server_id: server.server_id,
    qualified_name: server.qualified_name,
    tools,
  };
  return previewJson({ code: 0, message: 'success', data });
}
