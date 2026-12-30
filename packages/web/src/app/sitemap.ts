import type { MetadataRoute } from 'next';
import { pageOfServers } from '@/lib/server-directory';
import { isPreviewDirectoryEnabled, pageOfPreviewServers } from '@/lib/preview-directory';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = 'https://mcp-cn.com';
  const { servers } = isPreviewDirectoryEnabled()
    ? pageOfPreviewServers(1, 1000)
    : await pageOfServers(1, 1000);
  return [
    { url: base, changeFrequency: 'daily', priority: 1 },
    {
      url: base + '/playground',
      lastModified: new Date('2026-12-16T00:00:00.000Z'),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    ...servers.map(server => {
      const date = Date.parse(server.updated_at || server.created_at);
      return {
        url: base + '/server/' + server.server_id,
        ...(Number.isFinite(date) ? { lastModified: new Date(date) } : {}),
        changeFrequency: 'weekly' as const,
        priority: 0.7,
      };
    }),
  ];
}
