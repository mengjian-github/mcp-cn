import type { Metadata } from "next";
import { ServerInfo } from "@/schema";
import { loadServerDirectory } from "@/lib/server-directory";
import { getPackageName } from "@/utils";
import { DirectoryClient } from "./components/directory-client";
import { PublisherVerificationGuide } from "./components/publisher-verification-guide";

export const dynamic = "force-dynamic";

// 首页显式声明自身规范链接（根布局不再统一设置 canonical）
export const metadata: Metadata = {
  alternates: {
    canonical: "https://mcp-cn.com",
  },
};

/**
 * 首页（服务端组件）：在服务端加载 MCP 目录数据后注入客户端目录组件，
 * 确保 SSR HTML 与搜索爬虫首屏看到真实服务卡片而非空状态。
 */
export default async function HomePage() {
  const { servers, error } = await loadServerDirectory();

  const initialServers: ServerInfo[] = servers;
  const initialError: string | null = error;
  const filesystemPackageName = "@modelcontextprotocol/server-filesystem";
  const filesystemServer = initialServers.find(
    (server) => getPackageName(server.package_url) === filesystemPackageName,
  );

  // 生成热门服务列表用于结构化数据
  const popularServers = initialServers
    .filter((server) => server.use_count > 0)
    .sort((a, b) => (b.use_count || 0) - (a.use_count || 0))
    .slice(0, 10);

  return (
    <>
      {/* 增强的结构化数据 */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "MCP Hub 中国",
            description: "精选优质 MCP 服务平台，不追求大而全，只推荐最好用的",
            url: "https://mcp-cn.com",
            potentialAction: {
              "@type": "SearchAction",
              target: {
                "@type": "EntryPoint",
                urlTemplate: "https://mcp-cn.com/?search={search_term_string}",
              },
              "query-input": "required name=search_term_string",
            },
            publisher: {
              "@type": "Organization",
              name: "MCP Hub 中国",
              url: "https://mcp-cn.com",
              logo: {
                "@type": "ImageObject",
                url: "https://mcp-cn.com/logo.svg",
              },
              sameAs: ["https://github.com/mengjian-github/mcp-cn"],
            },
            mainEntity: {
              "@type": "ItemList",
              name: "精选 MCP 服务",
              description: "经过严格筛选的高质量 MCP 服务列表",
              numberOfItems: popularServers.length,
              itemListElement: popularServers.map((server, index) => ({
                "@type": "SoftwareApplication",
                position: index + 1,
                name: server.display_name,
                description: server.description,
                url: `https://mcp-cn.com/server/${server.server_id}`,
                applicationCategory: "DeveloperApplication",
                author: {
                  "@type": "Person",
                  name: server.creator,
                },
                downloadUrl: server.package_url,
                interactionStatistic: {
                  "@type": "InteractionCounter",
                  interactionType: "https://schema.org/DownloadAction",
                  userInteractionCount: server.use_count,
                },
              })),
            },
          }).replace(/</g, "\\u003c"),
        }}
      />

      {/* FAQ 结构化数据 */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: [
              {
                "@type": "Question",
                name: "什么是 MCP (Model Context Protocol)?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "MCP 是 Model Context Protocol 的缩写，是一个开放的协议标准，用于 AI 模型与外部工具和服务的集成。它允许 AI 应用程序访问各种数据源和功能，极大地扩展了 AI 的能力边界。",
                },
              },
              {
                "@type": "Question",
                name: "MCP Hub 中国支持哪些平台?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "MCP Hub 中国支持多个主流 AI 开发平台，包括 Cursor、Claude Desktop、Windsurf 等。我们提供详细的集成指南，帮助开发者在不同平台上快速集成 MCP 服务。",
                },
              },
              {
                "@type": "Question",
                name: "如何在我的项目中使用 MCP 服务?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "使用 MCP 服务非常简单：1) 在 MCP Hub 中国搜索合适的服务；2) 查看服务详情和 API 文档；3) 按照提供的集成指南进行配置；4) 在你的 AI 应用中调用相应的功能。我们提供完整的中文文档和示例代码。",
                },
              },
            ],
          }).replace(/</g, "\\u003c"),
        }}
      />

      <DirectoryClient
        initialServers={initialServers}
        initialError={initialError}
      />

      {/* 仅在真实目录记录与完整包名严格匹配时展示唯一的 Filesystem 实例。 */}
      {filesystemServer ? (
        <PublisherVerificationGuide
          serverId={filesystemServer.server_id}
          displayName={filesystemServer.display_name}
          publisher={filesystemServer.creator}
          packageName={filesystemPackageName}
          packageUrl={filesystemServer.package_url}
        />
      ) : null}
    </>
  );
}
