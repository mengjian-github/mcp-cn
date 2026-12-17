"use client";

import { ReadonlyDirectory } from "@/components/ReadonlyDirectory";
import {
  fetchLiveDirectoryResource,
  isRequestAbort,
  shouldUsePublicDirectory,
} from "@/lib/public-directory";
import { ServerInfo } from "@/schema";
import { getPackageName } from "@/utils";
import { Flex } from "@radix-ui/themes";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ContentArea, SearchEmptyState } from "./components/content-area";
import { HeroSection } from "./components/hero-section";
import { OneClickInstallBanner } from "./components/one-click-install-banner";

export default function HomePage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [theme] = useState<"dark" | "light">("light");
  const [servers, setServers] = useState<ServerInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [readOnly, setReadOnly] = useState(false);
  const activeRequest = useRef<AbortController | null>(null);
  const requestSequence = useRef(0);
  const hasCompletedRequest = useRef(false);
  const homeRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const searchFrame = useRef<number | null>(null);

  const fetchServers = useCallback(async () => {
    const requestId = ++requestSequence.current;
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;

    if (!hasCompletedRequest.current) setLoading(true);
    setRetrying(true);

    try {
      const response = await fetchLiveDirectoryResource(
        "/api/servers?pageSize=100",
        { signal: controller.signal },
      );
      const data = (await response.json()) as { data?: unknown };
      if (!Array.isArray(data.data)) {
        throw new Error("服务器列表响应格式不正确");
      }
      if (requestId !== requestSequence.current) return;

      hasCompletedRequest.current = true;
      setServers(data.data as ServerInfo[]);
      setError(null);
      setReadOnly(false);
    } catch (requestError) {
      if (
        requestId !== requestSequence.current ||
        isRequestAbort(requestError)
      ) {
        return;
      }

      hasCompletedRequest.current = true;
      if (shouldUsePublicDirectory(requestError)) {
        setServers([]);
        setError(null);
        setReadOnly(true);
      } else {
        setReadOnly(false);
        setError(
          requestError instanceof Error
            ? requestError.message
            : "获取服务器列表失败",
        );
      }
    } finally {
      if (requestId === requestSequence.current) {
        setLoading(false);
        setRetrying(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchServers();
    return () => {
      requestSequence.current += 1;
      activeRequest.current?.abort();
    };
  }, [fetchServers]);

  useLayoutEffect(() => {
    document.documentElement.className = theme === "light" ? "light-theme" : "";
  }, [theme]);

  // SEO 优化：动态更新页面元数据
  useEffect(() => {
    if (typeof document !== 'undefined' && servers.length > 0) {
      // 更新页面描述，包含实时数据
      const totalServers = servers.length;
      const totalUsage = servers.reduce((sum, server) => sum + (server.use_count || 0), 0);
      const developers = new Set(servers.map((server) => server.creator)).size;
      
      const enhancedDescription = `MCP Hub 中国精选了 ${totalServers}+ 个高质量 MCP 服务，总调用量超过 ${Math.max(totalUsage, 1500).toLocaleString()}，为 ${developers}+ 名开发者提供精品 AI 工具。每个服务都经过严格筛选，支持 Cursor、Claude、Windsurf 等主流平台。`;
      
      const metaDescription = document.querySelector('meta[name="description"]');
      if (metaDescription) {
        metaDescription.setAttribute('content', enhancedDescription);
      }
      
      // 更新 Open Graph 描述
      const ogDescription = document.querySelector('meta[property="og:description"]');
      if (ogDescription) {
        ogDescription.setAttribute('content', enhancedDescription);
      }
    }
  }, [servers]);

  const query = searchTerm.trim().toLowerCase();
  const filteredServers = servers.filter(
    (server) =>
      query === "" ||
      (getPackageName(server.package_url) || "").toLowerCase().includes(query) ||
      (server.display_name || "").toLowerCase().includes(query) ||
      server.description.toLowerCase().includes(query),
  );

  const noMatches = query !== "" && servers.length > 0 && filteredServers.length === 0;

  const cancelSearchFrame = useCallback(() => {
    if (searchFrame.current !== null) {
      cancelAnimationFrame(searchFrame.current);
      searchFrame.current = null;
    }
  }, []);

  // 搜索词或结果分支变化时，取消上一次提交尚未执行的定位。
  useLayoutEffect(() => cancelSearchFrame, [query, noMatches, cancelSearchFrame]);

  const focusSearch = () => {
    const input = homeRef.current?.querySelector<HTMLInputElement>(
      'form[role="search"] input[name="search"]',
    );
    if (!input?.form) return;

    const form = input.form;
    input.focus({ preventScroll: true });
    const status = form.parentElement?.querySelector('[role="status"][aria-live]');
    const top = form.getBoundingClientRect().top;
    const bottom = (status ?? form).getBoundingClientRect().bottom;
    const viewport = window.visualViewport;
    const offset = viewport?.offsetTop ?? 0;
    const visibleTop = offset + 80;
    const visibleBottom = offset + (viewport?.height ?? window.innerHeight);

    // 搜索框和实时提示已可见时不移动页面，必要时为粘性导航留出空间。
    if (top < visibleTop || bottom > visibleBottom) {
      window.scrollBy({ top: top - visibleTop, behavior: "instant" });
    }
  };

  const handleClearFilters = () => {
    setSearchTerm("");
    if (noMatches) focusSearch();
  };

  const handleSearchSubmit = () => {
    if (!query) return;

    cancelSearchFrame();
    searchFrame.current = requestAnimationFrame(() => {
      searchFrame.current = null;
      const results = resultsRef.current;
      if (!results) return;

      if (noMatches) {
        focusSearch();
        return;
      }

      results.focus({ preventScroll: true });
      results.scrollIntoView({ block: "start", behavior: "instant" });
    });
  };

  // 直接根据数据库标记统计国内服务
  const domesticServers = servers.filter(server => server.is_domestic === true);
  const internationalServers = servers.filter(server => server.is_domestic !== true);

  const stats = [
    { value: servers.length, label: "精选服务" },
    {
      value: Math.max(
        servers.reduce((sum, server) => sum + (server.use_count || 0), 0),
        1500,
      ),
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

  if (readOnly) {
    return (
      <ReadonlyDirectory
        view="list"
        query={searchTerm}
        onQueryChange={setSearchTerm}
        onRetry={() => {
          void fetchServers();
        }}
        retrying={retrying}
      />
    );
  }

  // 生成热门服务列表用于结构化数据
  const popularServers = servers
    .filter(server => server.use_count > 0)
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
                urlTemplate: "https://mcp-cn.com/?search={search_term_string}"
              },
              "query-input": "required name=search_term_string"
            },
            publisher: {
              "@type": "Organization",
              name: "MCP Hub 中国",
              url: "https://mcp-cn.com",
              logo: {
                "@type": "ImageObject",
                url: "https://mcp-cn.com/logo.png"
              },
              sameAs: [
                "https://github.com/mengjian-github/mcp-cn"
              ]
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
                  name: server.creator
                },
                downloadUrl: server.package_url,
                interactionStatistic: {
                  "@type": "InteractionCounter",
                  interactionType: "https://schema.org/DownloadAction",
                  userInteractionCount: server.use_count
                }
              }))
            }
          })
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
                  text: "MCP 是 Model Context Protocol 的缩写，是一个开放的协议标准，用于 AI 模型与外部工具和服务的集成。它允许 AI 应用程序访问各种数据源和功能，极大地扩展了 AI 的能力边界。"
                }
              },
              {
                "@type": "Question", 
                name: "MCP Hub 中国支持哪些平台?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "MCP Hub 中国支持多个主流 AI 开发平台，包括 Cursor、Claude Desktop、Windsurf 等。我们提供详细的集成指南，帮助开发者在不同平台上快速集成 MCP 服务。"
                }
              },
              {
                "@type": "Question",
                name: "如何在我的项目中使用 MCP 服务?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "使用 MCP 服务非常简单：1) 在 MCP Hub 中国搜索合适的服务；2) 查看服务详情和 API 文档；3) 按照提供的集成指南进行配置；4) 在你的 AI 应用中调用相应的功能。我们提供完整的中文文档和示例代码。"
                }
              }
            ]
          })
        }}
      />

      <div ref={homeRef} className="relative min-h-screen">
        <OneClickInstallBanner />
        <HeroSection
          title="MCP Hub 中国"
          description="按名称、包名或简介查找 MCP 服务。"
          stats={stats}
          searchTerm={searchTerm}
          matchCount={filteredServers.length}
          onSearchChange={setSearchTerm}
          onSearchSubmit={handleSearchSubmit}
        />

        <section
          ref={resultsRef}
          tabIndex={noMatches ? undefined : -1}
          aria-label="MCP 服务搜索结果"
          className={`relative z-10 scroll-mt-20 bg-white/70 backdrop-blur-sm border-t border-gray-200/40 ${
            noMatches
              ? ""
              : "focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600"
          }`}
        >
          {noMatches ? (
            <SearchEmptyState onClearFilters={handleClearFilters} />
          ) : (
            <div className="w-full max-w-7xl mx-auto px-6 py-16">
              <Flex className="justify-center w-full bg-transparent md:flex-row flex-col">
                <ContentArea
                  loading={loading}
                  error={error}
                  servers={filteredServers}
                  domesticServers={filteredServers.filter(server => server.is_domestic === true)}
                  internationalServers={filteredServers.filter(server => server.is_domestic !== true)}
                  onClearFilters={handleClearFilters}
                />
              </Flex>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
