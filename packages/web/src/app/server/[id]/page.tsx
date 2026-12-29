import type { Metadata } from "next";
import { cache } from "react";
import { lookup, FieldGuide } from "../../learn/reading";
import { notFound } from "next/navigation";
import { getServerDetail } from "./data";
import { ServerDetailClient } from "./server-detail-client";

// One snapshot per Server Components request. No process-wide cache.
const detail = cache((serverId: string) => getServerDetail({ serverId }));

interface ServerDetailPageProps {
  params: Promise<{ id: string }>
}

/**
 * 服务器详情页面（服务端组件）：SSR 预取详情并生成每服务独立的元数据。
 */
export async function generateMetadata({
  params,
}: ServerDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  if (!/^[1-9][0-9]{0,14}$/.test(id)) {
    return { title: { absolute: "未找到服务器 - MCP Hub 中国" } };
  }
  const { server, unavailable } = await detail(id);
  if (!server && unavailable) {
    return { title: { absolute: "服务资料暂不可用 - MCP Hub 中国" } };
  }
  if (!server) {
    return { title: { absolute: "未找到服务器 - MCP Hub 中国" } };
  }
  const reading = lookup(id, server);
  const title = reading
    ? `${reading.term} · ${reading.label} - MCP Hub 中国`
    : `${server.display_name} - MCP Hub 中国`;
  const description = reading ? `${reading.term}。${reading.summary}` : server.description;
  const url = `https://mcp-cn.com/server/${id}`;
  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: `/server/${id}`,
    },
    openGraph: {
      url,
      title,
      description,
    },
  };
}

export default async function ServerDetailPage({ params }: ServerDetailPageProps) {
  const { id } = await params;
  if (!/^[1-9][0-9]{0,14}$/.test(id)) {
    notFound();
  }
  const { server, unavailable } = await detail(id);
  if (!server && !unavailable) {
    notFound();
  }
  const reading = lookup(id, server);
  return (
    <ServerDetailClient
      serverId={id}
      lessonHeading={reading?.term}
      lessonLabel={reading?.label}
      lessonSummary={reading?.summary}
      initialData={server ?? undefined}
      initialUnavailable={server ? false : unavailable}
    >
      {reading ? <FieldGuide reading={reading} /> : null}
    </ServerDetailClient>
  );
}
