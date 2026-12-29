import type { Metadata } from "next";
import { loadServerDirectory } from "@/lib/server-directory";
import { DirectoryClient } from "./components/directory-client";
import { DirectoryReading, lookup } from "./learn/reading";

export const dynamic = "force-dynamic";

const title = "MCP Hub 中国 · MCP Hub China｜按任务查找 MCP 服务和连接指南";
const description = "MCP Hub China 中文目录。从查找文档、核对地图到分析表格，按任务筛选服务，分清软件包、连接方式、工具权限和实际返回结果，查看中文练习。";
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "https://mcp-cn.com/" },
  twitter: { title, description },
};

export default async function HomePage() {
  const { servers, error } = await loadServerDirectory();
  const directory = servers.map(server => {
    const guide = lookup(String(server.server_id), server);
    return guide ? { ...server, description: guide.label } : server;
  });
  const catalog = servers.map(({server_id, display_name}, i) => ({
    "@type": "ListItem",
    position: i + 1,
    url: `https://mcp-cn.com/server/${server_id}`,
    name: display_name,
  }));
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: "MCP Hub 中国",
        alternateName: "MCP Hub China",
        description,
        url: "https://mcp-cn.com/",
      },
      ...(catalog.length ? [{ "@type": "ItemList", itemListElement: catalog }] : []),
    ],
  };
  return (
    <>
      <script type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
      <DirectoryClient initialServers={directory} initialError={error} />
      {!error && servers.length > 0 && <DirectoryReading area="home" />}
    </>
  );
}
