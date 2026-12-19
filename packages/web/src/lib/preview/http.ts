import { NextResponse, type NextRequest } from 'next/server';
import { previewServer, previewServers, previewTools } from './fixtures';
import { previewIdentity } from './mode';

export function previewJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      'Cache-Control': 'private, no-store, max-age=0',
      'CDN-Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

export function previewUnavailable() {
  return previewJson({ code: 503, message: '隔离预览身份或数据不可用' }, 503);
}

export function denyPreviewWrite() {
  return previewJson({ code: 403, message: '隔离预览仅允许读取本地数据' }, 403);
}

function invalidRead() {
  return previewJson({ code: 400, message: '不支持的预览查询' }, 400);
}

function positiveInteger(value: string | null, defaultValue: number) {
  if (value === null) return defaultValue;
  if (!/^[1-9]\d*$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : null;
}

export function readPreview(request: NextRequest, operation: 'servers' | 'details' | 'tools') {
  if (!previewIdentity) return previewUnavailable();
  if (request.method !== 'GET' && request.method !== 'HEAD') return denyPreviewWrite();
  const params = request.nextUrl.searchParams;
  const allowed = operation === 'servers'
    ? ['keywords', 'page', 'pageSize']
    : ['serverId', 'qualifiedName'];
  for (const key of params.keys()) {
    if (!allowed.includes(key) || params.getAll(key).length !== 1) return invalidRead();
  }

  if (operation === 'servers') {
    const page = positiveInteger(params.get('page'), 1);
    const pageSize = positiveInteger(params.get('pageSize'), 10);
    if (!page || !pageSize || !Number.isSafeInteger(page * pageSize)) return invalidRead();
    const servers = previewServers(params.get('keywords') ?? '');
    const start = (page - 1) * pageSize;
    return previewJson({
      code: 0,
      message: 'success',
      data: servers.slice(start, start + pageSize),
      pagination: { total: servers.length, page, pageSize },
    });
  }

  if (operation !== 'details' && operation !== 'tools') return invalidRead();
  const id = params.get('serverId') ?? '';
  const name = params.get('qualifiedName') ?? '';
  if ((!id && !name) || (id && !/^[1-9]\d*$/.test(id))) return invalidRead();
  const data = operation === 'details' ? previewServer(id, name) : previewTools(id, name);
  if (!data) return previewJson({ code: 404, message: '本地预览中没有该服务' }, 404);
  return previewJson({ code: 0, message: 'success', data });
}
