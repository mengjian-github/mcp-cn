"use client";

import { useServerStore } from "@/store/server";
import { getPackageName } from "@/utils";
import { SEO } from "@/components/seo";
import { Flex } from "@radix-ui/themes";
import { useEffect, useLayoutEffect, useState } from "react";
import { ContentArea } from "./components/content-area";
import { HeroSection } from "./components/hero-section";
import { OneClickInstallBanner } from "./components/one-click-install-banner";

const CATEGORY_GUIDES = [
  {
    name: "数据库",
    description:
      "让 AI 安全地查询和分析你的数据。典型如 PostgreSQL、SQLite 等官方维护的 MCP 服务器，通过只读或受控连接访问数据库，适合报表、排查和数据分析场景。",
  },
  {
    name: "文件",
    description:
      "读写本地文件与文档。官方 filesystem 等 MCP 服务器可以让 Claude Desktop、Cursor 在你授权的目录内检索和处理文件，适合代码库梳理与文档整理。",
  },
  {
    name: "浏览器",
    description:
      "网页浏览与自动化。Puppeteer、Playwright 等开源 MCP 服务器让 AI 打开页面、截图和提取内容，适合信息核对与网页调试。",
  },
  {
    name: "网络",
    description:
      "HTTP 请求与外部 API 集成。fetch 等官方 MCP 服务器让模型抓取网页和调用接口，是把 AI 接入真实世界数据的最常用方式。",
  },
];

const FAQ_ITEMS = [
  {
    question: "什么是 MCP（Model Context Protocol）？",
    answer:
      "MCP 是 Anthropic 发起的开放协议（Model Context Protocol），为 AI 模型与外部工具之间提供标准化的连接方式。通过 MCP 服务器，Claude、Cursor 等 AI 客户端可以安全地访问数据库、文件系统、浏览器和网络 API。MCP Hub 中国（mcp hub 中国）就是这个生态的中文导航与服务平台。",
  },
  {
    question: "如何挑选合适的 MCP 服务器？",
    answer:
      "建议按三步挑选：一看来源，优先选择官方或活跃维护的开源仓库；二看需求，从数据库、文件、浏览器、网络等分类出发匹配你的场景；三看配置成本，阅读安装指南确认需要哪些环境变量。本站的每个条目都标注了人工验证说明，可以直接在上方目录里筛选比较。",
  },
  {
    question: "国内使用 MCP 服务器可用性如何？",
    answer:
      "大部分开源 MCP 服务器通过 npm 安装、本地运行，数据直连你配置的服务（如自建数据库），在国内网络环境下可正常使用；少数需要访问境外服务的条目，我们在描述中如实说明依赖。目录中标记为国内服务（is_domestic）的条目面向国内用户更为友好。",
  },
];

export default function HomePage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState("全部");
  const [theme] = useState<"dark" | "light">("light");
  const { servers, loading, error, fetchServers } = useServerStore();

  useEffect(() => {
    fetchServers();
  }, [fetchServers]);

  useLayoutEffect(() => {
    document.documentElement.className = theme === "light" ? "light-theme" : "";
  }, [theme]);

  const handleClearFilters = () => {
    setSearchTerm("");
    setActiveCategory("全部");
  };

  const scrollToDirectory = () => {
    document.getElementById("servers")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleCategoryGuideClick = (category: string) => {
    setActiveCategory(category);
    scrollToDirectory();
  };

  const filteredServers = servers.filter(
    (server) =>
      (searchTerm === "" ||
        (getPackageName(server.package_url) || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        (server.display_name || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        server.description.toLowerCase().includes(searchTerm.toLowerCase())) &&
      (activeCategory === "全部" ||
        (server.tag || "").split(",").some((t) => t.trim() === activeCategory)),
  );

  // 从所有服务器的标签中归纳分类，供首屏分类筛选使用
  const categories = [
    "全部",
    ...Array.from(
      new Set(
        servers
          .flatMap((server) => (server.tag || "").split(","))
          .map((t) => t.trim())
          .filter(Boolean),
      ),
    ),
  ].slice(0, 11);

  // 直接根据数据库标记统计国内服务
  const domesticServers = servers.filter((server) => server.is_domestic === true);

  const stats = [
    { value: servers.length, label: "精选服务" },
    {
      value: servers.reduce((sum, server) => sum + (server.use_count || 0), 0),
      label: "总调用量",
    },
    {
      value: new Set(servers.map((server) => server.creator)).size,
      label: "优质开发者",
    },
    {
      value: domesticServers.length,
      label: "国内服务",
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent mx-auto"></div>
          <p className="mt-6 text-gray-600 text-lg">正在加载 MCP 生态...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-red-50 via-white to-orange-50">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <p className="text-red-600 mb-6 text-lg">{error}</p>
          <button
            onClick={fetchServers}
            className="px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-lg hover:from-blue-600 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
          >
            重新加载
          </button>
        </div>
      </div>
    );
  }

  // 生成热门服务列表用于结构化数据
  const popularServers = servers
    .filter((server) => server.use_count > 0)
    .sort((a, b) => (b.use_count || 0) - (a.use_count || 0))
    .slice(0, 10);

  return (
    <>
      {/* 首页 SEO：独立 title，自引用 canonical https://mcp-cn.com */}
      <SEO
        title="精选 MCP 服务器导航与接入指南"
        description="一句话答案：MCP Hub 中国（mcp hub 中国）是一个精选 MCP 服务器（mcp 服务器）的导航（mcp 导航）与服务平台（mcp 服务平台），人工验证并收录真实好用的开源 MCP 服务器，提供中文说明与 Claude / Cursor 接入指南。"
        keywords={[
          "mcp hub",
          "mcp hub 中国",
          "mcp 服务器",
          "mcp 导航",
          "mcp 服务平台",
        ]}
      />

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
                url: "https://mcp-cn.com/logo.png",
              },
              sameAs: ["https://github.com/mengjian-github/mcp-cn"],
            },
            mainEntity: {
              "@type": "ItemList",
              name: "精选 MCP 服务",
              description: "经过人工验证的高质量 MCP 服务列表",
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
              })),
            },
          }),
        }}
      />

      {/* FAQ 结构化数据 */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: FAQ_ITEMS.map((item) => ({
              "@type": "Question",
              name: item.question,
              acceptedAnswer: {
                "@type": "Answer",
                text: item.answer,
              },
            })),
          }),
        }}
      />

      <div className="relative min-h-screen">
        <OneClickInstallBanner />

        {/* 第 1 屏：一句话答案 + 搜索与分类筛选（首屏目录入口） */}
        <HeroSection
          title="MCP Hub 中国"
          description="一句话答案：MCP Hub 中国（mcp hub 中国）是一个精选 MCP 服务器（mcp 服务器）的中文导航（mcp 导航）与服务平台（mcp 服务平台）。我们人工验证并收录真实好用的开源 MCP 服务器，为每一条提供中文说明、入选理由和 Claude / Cursor 接入指南——在下方目录即可搜索并按分类筛选。"
          stats={stats}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          categories={categories}
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
        />

        {/* 第 2 节：首屏目录（搜索 + 分类筛选，真实精选 MCP 服务器） */}
        <section
          id="servers"
          className="relative z-10 bg-white/70 backdrop-blur-sm border-t border-gray-200/40"
          aria-label="MCP 服务器目录"
        >
          <div className="w-full max-w-7xl mx-auto px-6 py-16">
            <Flex className="justify-center w-full bg-transparent md:flex-row flex-col">
              <ContentArea
                loading={loading}
                error={error}
                servers={filteredServers}
                domesticServers={filteredServers.filter(
                  (server) => server.is_domestic === true,
                )}
                internationalServers={filteredServers.filter(
                  (server) => server.is_domestic !== true,
                )}
                onClearFilters={handleClearFilters}
              />
            </Flex>
          </div>
        </section>

        {/* 第 3 节：精选推荐与入选标准（人工验证） */}
        <section className="relative z-10 border-t border-gray-200/40 bg-gradient-to-b from-blue-50/40 to-white">
          <div className="max-w-4xl mx-auto px-6 py-16">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">
              精选推荐与入选标准：每个 MCP 服务器都经人工验证
            </h2>
            <p className="text-gray-600 leading-relaxed mb-6">
              MCP Hub 中国的 mcp 服务器目录不是大而全的堆砌，而是人工验证后的精选推荐。
              每一条收录都经过人工核对，入选标准如下：
            </p>
            <ul className="space-y-4 text-gray-700 leading-relaxed">
              <li className="flex gap-3">
                <span className="text-blue-600 font-bold">①</span>
                <span>
                  <strong>来源真实</strong>：项目必须是官方仓库或活跃维护的开源仓库，
                  我们逐一核对 GitHub 源头，不收录来路不明的封装。
                </span>
              </li>
              <li className="flex gap-3">
                <span className="text-blue-600 font-bold">②</span>
                <span>
                  <strong>描述与安装指南以官方文档为准</strong>：每个条目的中文描述和安装配置均来自项目官方
                  README，需要环境变量（如 API 密钥）的条目都会明确标注。
                </span>
              </li>
              <li className="flex gap-3">
                <span className="text-blue-600 font-bold">③</span>
                <span>
                  <strong>实用优先</strong>：优先收录数据库、文件、浏览器、网络等高频场景中真正解决问题的工具，
                  国内可用性在描述中如实说明。
                </span>
              </li>
            </ul>
            <p className="text-sm text-gray-500 mt-6">
              目录中每个条目都带有「人工验证说明」，标注其验证原因——这就是本站作为 mcp 导航的可靠性来源。
            </p>
          </div>
        </section>

        {/* 第 4 节：如何把 MCP 服务器接入你的客户端 */}
        <section className="relative z-10 border-t border-gray-200/40 bg-white">
          <div className="max-w-4xl mx-auto px-6 py-16">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">
              如何把 MCP 服务器接入你的客户端（Claude / Cursor 等）
            </h2>
            <p className="text-gray-600 leading-relaxed mb-8">
              在上方目录中选中一个 mcp 服务器后，接入只需三步。以 Claude Desktop 和 Cursor
              为例，通用流程一致：
            </p>
            <ol className="space-y-6 text-gray-700 leading-relaxed">
              <li>
                <strong>第 1 步：找到服务。</strong>
                在目录中搜索或按分类筛选，点进服务详情页，阅读该条目经过人工验证的安装指南。
              </li>
              <li>
                <strong>第 2 步：在客户端配置文件中注册。</strong>
                大多数基于 npm 的 MCP 服务器用如下格式（把包名和参数换成详情页给出的内容）：
                <pre className="mt-3 p-4 bg-gray-50 border border-gray-200 rounded-xl text-sm overflow-x-auto">
                  <code>{`{
  "mcpServers": {
    "服务器名称": {
      "command": "npx",
      "args": ["-y", "npm 包名"],
      "env": { "API_KEY": "你自己的密钥" }
    }
  }
}`}</code>
                </pre>
                Claude Desktop 写入 <code>claude_desktop_config.json</code>，Cursor 写入
                MCP 配置（Settings → MCP）。也可以使用本站的一键安装或 CLI（<code>mcp install</code>）自动完成。
              </li>
              <li>
                <strong>第 3 步：重启客户端并验证。</strong>
                重启 Claude Desktop / Cursor 后，在工具列表中确认该 MCP 服务器已连接，
                然后直接向 AI 提问即可调用其能力。
              </li>
            </ol>
          </div>
        </section>

        {/* 第 5 节：分类导读 */}
        <section className="relative z-10 border-t border-gray-200/40 bg-gradient-to-b from-white to-blue-50/40">
          <div className="max-w-4xl mx-auto px-6 py-16">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">
              分类导读：数据库、文件、浏览器、网络
            </h2>
            <p className="text-gray-600 leading-relaxed mb-8">
              不确定从哪类 mcp 服务器开始？按场景阅读下面的导读，点击任一分类即可回到目录并自动筛选：
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {CATEGORY_GUIDES.map((guide) => (
                <button
                  key={guide.name}
                  type="button"
                  onClick={() => handleCategoryGuideClick(guide.name)}
                  className="text-left p-6 bg-white/80 backdrop-blur-sm border border-gray-200/60 rounded-2xl shadow-sm hover:shadow-md hover:border-blue-300 transition-all duration-200"
                >
                  <h3 className="text-lg font-bold text-gray-800 mb-2">
                    {guide.name}
                    <span className="ml-2 text-sm font-normal text-blue-600">在目录中筛选 →</span>
                  </h3>
                  <p className="text-sm text-gray-600 leading-relaxed">{guide.description}</p>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 第 6 节：FAQ */}
        <section className="relative z-10 border-t border-gray-200/40 bg-white">
          <div className="max-w-4xl mx-auto px-6 py-16">
            <h2 className="text-3xl font-bold text-gray-800 mb-8">
              常见问题（FAQ）：什么是 MCP、如何挑选、国内可用性
            </h2>
            <div className="space-y-8">
              {FAQ_ITEMS.map((item) => (
                <div key={item.question}>
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">{item.question}</h3>
                  <p className="text-gray-600 leading-relaxed">{item.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 第 7 节：收尾引导，回到目录筛选 */}
        <section className="relative z-10 border-t border-gray-200/40 bg-gradient-to-b from-blue-50/60 to-indigo-50/40">
          <div className="max-w-3xl mx-auto px-6 py-16 text-center">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              现在，回到目录筛选你的第一个 MCP 服务器
            </h2>
            <p className="text-gray-600 leading-relaxed mb-8">
              MCP Hub 中国不替你做决定——用上方的搜索框和分类筛选，
              在这个经过人工验证的 mcp 导航目录里，找到最适合你的 mcp 服务器。
            </p>
            <button
              type="button"
              onClick={scrollToDirectory}
              className="px-8 py-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:from-blue-600 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 font-medium"
            >
              ↑ 回到目录，开始筛选
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
