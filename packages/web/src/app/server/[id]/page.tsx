import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getServerDetail } from "./data";
import { ServerDetailClient } from "./server-detail-client";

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
  const { server } = await getServerDetail({ serverId: id });
  if (!server) {
    return { title: { absolute: "未找到服务器 - MCP Hub 中国" } };
  }
  const url = `https://mcp-cn.com/server/${id}`;
  return {
    title: { absolute: `${server.display_name} - MCP Hub 中国` },
    description: server.description,
    alternates: {
      canonical: `/server/${id}`,
    },
    openGraph: {
      url,
      title: `${server.display_name} - MCP Hub 中国`,
      description: server.description,
    },
  };
}

export default async function ServerDetailPage({ params }: ServerDetailPageProps) {
  const { id } = await params;
  if (!/^[1-9][0-9]{0,14}$/.test(id)) {
    notFound();
  }
  const { server, unavailable } = await getServerDetail({ serverId: id });
  if (!server && !unavailable) {
    notFound();
  }
  return (
    <ServerDetailClient
      serverId={id}
      initialData={server ?? undefined}
      initialUnavailable={server ? false : unavailable}
    />
  );
}
