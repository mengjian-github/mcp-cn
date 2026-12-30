import { serverInfoSchema, type ServerInfo } from '@/schema/servers';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import fixtureDocument from './preview-directory-fixtures.json';

/**
 * Preview isolation is deliberately opt-in. Production never selects fixtures
 * implicitly from a missing binding, failed request, hostname or build stage.
 */
export function isPreviewDirectoryEnabled(): boolean {
  return process.env.MCP_PREVIEW_DIRECTORY === '1';
}

export const previewDirectoryHeaders = {
  'Cache-Control': 'no-cache, no-store, must-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
  'X-MCP-Preview-Directory': 'read-only-fixtures',
} as const;

const fixtureSchema = z.object({
  provenance: z.object({
    listingPath: z.string().min(1),
    packageName: z.string().min(1),
    packageUrl: z.string().url(),
    publisher: z.string().min(1),
    packageScope: z.string().min(1),
    upstreamInstructions: z.string().url(),
    operationalFields: z.string().min(1),
  }),
  servers: z.array(serverInfoSchema).min(1),
});

class PreviewDirectoryError extends Error {}

let cachedServers: ServerInfo[] | undefined;

/**
 * Parse only when the preview path is requested. Invalid or unsupported fixture
 * data fails closed; callers must never retry against Worker, D1 or Supabase.
 */
function readPreviewServers(): ServerInfo[] {
  if (!cachedServers) {
    const parsed = fixtureSchema.safeParse(fixtureDocument);
    if (!parsed.success) {
      cachedServers = undefined;
      throw new PreviewDirectoryError('预览目录数据不可用');
    }
    cachedServers = parsed.data.servers;
  }

  // Do not let a consumer mutate the module-level fixture cache.
  return cachedServers.map(server => ({
    ...server,
    connections: server.connections.map(connection => ({
      ...connection,
      config: {
        ...connection.config,
        args: [...connection.config.args],
        ...(connection.config.env ? { env: { ...connection.config.env } } : {}),
      },
    })),
  }));
}

/** Match the existing list contract: filter first, then paginate and report total. */
export function pageOfPreviewServers(
  page: number,
  pageSize: number,
  keywords?: string,
): { servers: ServerInfo[]; total: number } {
  if (!Number.isSafeInteger(page) || page < 1 ||
      !Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 1000 ||
      !Number.isSafeInteger(page * pageSize) || (keywords?.length ?? 0) > 128) {
    throw new PreviewDirectoryError('预览目录查询参数无效');
  }

  const keyword = keywords?.trim().toLowerCase();
  const matches = readPreviewServers().filter(server => {
    if (!keyword) return true;
    return [
      server.qualified_name,
      server.display_name,
      server.description,
      server.package_url,
      server.creator,
      server.tag ?? '',
    ].some(value => value.toLowerCase().includes(keyword));
  });
  const offset = (page - 1) * pageSize;

  return {
    servers: matches.slice(offset, offset + pageSize),
    total: matches.length,
  };
}

export function getPreviewServer({
  serverId,
  qualifiedName,
}: {
  serverId: string;
  qualifiedName: string;
}): ServerInfo | null {
  return readPreviewServers().find(server =>
    (qualifiedName && server.qualified_name === qualifiedName) ||
    (serverId && String(server.server_id) === serverId)
  ) ?? null;
}

export function previewDirectoryUnavailableResponse() {
  return NextResponse.json(
    { code: 503, message: '预览目录不可用，请检查只读数据。' },
    { status: 503, headers: previewDirectoryHeaders },
  );
}
