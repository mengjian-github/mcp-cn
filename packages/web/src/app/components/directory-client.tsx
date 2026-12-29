"use client";

import { ServerInfo } from "@/schema";
import { useServerStore } from "@/store/server";
import { getPackageName } from "@/utils";
import { Flex } from "@radix-ui/themes";
import { useEffect, useRef, useState } from "react";
import { ContentArea } from "./content-area";
import { HeroSection } from "./hero-section";
import { McpAccessGuide } from "./mcp-access-guide";
import { OneClickInstallBanner } from "./one-click-install-banner";

interface DirectoryClientProps {
  initialServers: ServerInfo[];
  initialError: string | null;
}

/**
 * 客户端目录组件：使用服务端注入的 initialServers 初始化 store，
 * 保证 SSR 标记与首次客户端渲染一致，仅在初始加载失败时自动重试。
 */
export function DirectoryClient({
  initialServers,
  initialError,
}: DirectoryClientProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [theme] = useState<"dark" | "light">("light");
  const [hydrated, setHydrated] = useState(false);
  const current = useServerStore((state) => state.servers);
  const servers = hydrated ? current : initialServers;
  const loading = useServerStore((state) => state.loading);
  const failure = useServerStore((state) => state.error);
  const error = hydrated ? failure : initialError;
  const initialize = useServerStore((state) => state.initialize);
  const fetchServers = useServerStore((state) => state.fetchServers);

  // 同步 store 与服务端注入的初始数据；初始加载失败时才自动重试。
  useEffect(() => {
    initialize(initialServers, initialError);
    setHydrated(true);
    if (initialError) {
      void fetchServers();
    }
  }, [initialize, fetchServers, initialServers, initialError]);

  useEffect(() => {
    document.documentElement.className = theme === "light" ? "light-theme" : "";
  }, [theme]);

  // SEO 优化：动态更新页面元数据
  useEffect(() => {
    if (typeof document !== "undefined" && servers.length > 0) {
      const totalServers = servers.length;
      const enhancedDescription = `MCP Hub 中国收录 ${totalServers} 个 MCP 服务。按用途搜索，查看可用工具、安装指引和所需配置。`;

      const metaDescription = document.querySelector('meta[name="description"]');
      if (metaDescription) {
        metaDescription.setAttribute("content", enhancedDescription);
      }

      const ogDescription = document.querySelector(
        'meta[property="og:description"]',
      );
      if (ogDescription) {
        ogDescription.setAttribute("content", enhancedDescription);
      }
    }
  }, [servers]);

  const handleClearFilters = () => {
    setSearchTerm("");
  };

  const resultsRef = useRef<HTMLElement>(null);
  const term = searchTerm.trim().toLowerCase();
  const filteredServers = servers.filter(server =>
    !term || [getPackageName(server.package_url), server.display_name, server.description, server.tag, server.qualified_name]
      .some(value => value?.toLowerCase().includes(term))
  );
  const stats = [
    { value: servers.length, label: "收录服务" },
    { value: servers.reduce((sum, item) => sum + Number(item.use_count || 0), 0), label: "累计使用记录" },
    { value: new Set(servers.map(item => item.creator).filter(Boolean)).size, label: "服务作者" },
    { value: servers.filter(item => item.quickInstallReady).length, label: "支持一键安装" },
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
            <svg
              className="w-8 h-8 text-red-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.082 16.5c-.77.833.192 2.5 1.732 2.5z"
              />
            </svg>
          </div>
          <p className="text-red-600 mb-6 text-lg">{error}</p>
          <button
            onClick={() => {
              void fetchServers();
            }}
            className="px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-lg hover:from-blue-600 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
          >
            重新加载
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen">
      {servers.some(server => server.quickInstallReady) && <OneClickInstallBanner />}
      <HeroSection
        title="MCP Hub 中国"
        description="按用途搜索 MCP 服务，查看工具说明、安装方式和所需配置。"
        stats={stats}
        searchTerm={searchTerm}
        matchCount={filteredServers.length}
        onSearchChange={setSearchTerm}
        onSearchSubmit={() => {
          resultsRef.current?.focus({ preventScroll: true });
          resultsRef.current?.scrollIntoView({ block: "start" });
        }}
      />

      <section ref={resultsRef} aria-label="MCP 服务搜索结果" tabIndex={-1} className="relative z-10 scroll-mt-20 bg-white/70 backdrop-blur-sm border-t border-gray-200/40">
        <div className="w-full max-w-7xl mx-auto px-4 py-8 sm:px-6 sm:py-10">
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

      {/* 本地与远程 MCP 折叠指南：位于服务目录之后，复用现有搜索状态 */}
      <McpAccessGuide
        onSearchByPurpose={(keyword) => {
          setSearchTerm(keyword);
          resultsRef.current?.focus({ preventScroll: true });
          resultsRef.current?.scrollIntoView({ block: "start" });
        }}
      />
    </div>
  );
}
