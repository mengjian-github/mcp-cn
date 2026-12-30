import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

class SupabaseUnavailableError extends Error {
  readonly status = 503;
}

// 仅在请求执行时读取配置，不保留失败的初始化结果。
function createSupabaseClient(key: string | undefined) {
  // An isolated preview must not initialize Supabase even if credentials are
  // accidentally present. Fixture failures are handled without a data fallback.
  if (process.env.MCP_PREVIEW_DIRECTORY === '1') {
    throw new SupabaseUnavailableError();
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const apiKey = key?.trim();
  if (!url || !apiKey) {
    throw new SupabaseUnavailableError();
  }

  try {
    const parsed = new URL(url);
    if (['https:', 'http:'].includes(parsed.protocol) && !parsed.username && !parsed.password) {
      return createClient(url, apiKey);
    }
  } catch {
    // 配置解析和 SDK 初始化异常统一处理，不暴露原始异常。
    throw new SupabaseUnavailableError();
  }
  throw new SupabaseUnavailableError();
}

// 公开查询仅使用 anon key。
export function getSupabase() {
  return createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

// 仅供已有的服务端写操作使用，不回退到其他权限。
export function getSupabaseAdmin() {
  return createSupabaseClient(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function isConnectionFailure(error: unknown, status?: number): boolean {
  if (error instanceof SyntaxError) return false;

  const failure = error as {
    code?: string;
    status?: number;
    statusCode?: number;
    name?: string;
    message?: string;
    cause?: { code?: string };
  } | null | undefined;
  const httpStatus = Number(status ?? failure?.status ?? failure?.statusCode);
  if (httpStatus === 401 || httpStatus === 403) return false;

  const code = String(failure?.code || failure?.cause?.code || '');
  // PostgREST 连接及连接池错误、PostgreSQL 连接异常和服务停机。
  if (/^(?:PGRST00[0-3]|08[0-9A-Z]{3}|57P0[1-3]|53300)$/.test(code)) return true;
  if (/^(?:PGRST\d{3}|[0-9A-Z]{5})$/.test(code) && code !== 'EPIPE') return false;

  // SDK 可能将 fetch 异常包装为 status 0 的查询结果，而非抛出异常。
  if ([0, 502, 503, 504].includes(httpStatus)) return true;
  const networkCode = /\b(?:ECONNREFUSED|ECONNRESET|ECONNABORTED|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|ENETUNREACH|EHOSTUNREACH|EPIPE|UND_ERR_(?:CONNECT_TIMEOUT|HEADERS_TIMEOUT|SOCKET))\b/i;
  const message = typeof error === 'string' ? error : failure?.message || '';
  return failure?.name === 'TimeoutError' || networkCode.test(code) || networkCode.test(message) ||
    /fetch failed|failed to fetch|network(?: request)? (?:error|failed|failure|unavailable)|networkerror|socket hang up|(?:connection|connect) (?:failed|failure|refused|reset|closed|unavailable|timed out|timeout)|(?:failed|unable) to connect|could not connect|database (?:is )?unavailable/i.test(message);
}

export function supabaseErrorResponse(
  error: unknown,
  status?: number,
  fallbackMessage = '服务器内部错误'
) {
  const unavailable = isConnectionFailure(error, status);
  const code = unavailable ? 503 : 500;
  return NextResponse.json(
    { code, message: unavailable ? '数据服务暂不可用，请稍后重试。' : fallbackMessage },
    {
      status: code,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
        Expires: '0',
      },
    }
  );
}
