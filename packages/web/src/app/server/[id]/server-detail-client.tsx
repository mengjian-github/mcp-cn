"use client";

import { ServerInfo, ServerTool } from "@/schema";
import { Text } from "@radix-ui/themes";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { FC, type ReactNode, useState } from "react";
import { Breadcrumb } from "./components/breadcrumb";
import { ServerHeader } from "./components/server-header";
import { TabsSection } from "./components/tabs-section";

interface ServerDetailClientProps {
  serverId: string;
  /** 服务端预取的详情，用于 SSR 内容与 react-query initialData */
  initialData?: ServerInfo;
  /** 服务端数据源临时不可用时，交由客户端重新请求并可重试 */
  initialUnavailable: boolean;
  children?: ReactNode;
  lessonHeading?: string;
  lessonLabel?: string;
  lessonSummary?: string;
}

/**
 * 服务器详情页的客户端交互部分
 */
export const ServerDetailClient: FC<ServerDetailClientProps> = ({
  serverId,
  initialData,
  initialUnavailable,
  children,
  lessonHeading,
  lessonLabel,
  lessonSummary,
}) => {
  const router = useRouter();

  const [isLiked, setIsLiked] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  /**
   * 获取服务器详情
   */
  const fetchServerDetail = async (
    signal: AbortSignal,
  ): Promise<ServerInfo> => {
    const response = await fetch(
      `/api/servers/get_details?serverId=${encodeURIComponent(serverId)}`,
      { signal },
    );

    if (!response.ok) throw new Error(response.status === 404 ? "not_found" : "unavailable");
    const responseData = (await response.json()) as {
      code: number;
      data: ServerInfo;
      message: string;
    };

    if (responseData.code === 0) {
      return responseData.data;
    }
    throw new Error(responseData.message);
  };

  // 使用 useQuery 请求服务器数据（SSR 已提供 initialData）
  const serverQuery = useQuery({
    queryKey: ["serverDetail", serverId],
    queryFn: ({ signal }) => fetchServerDetail(signal),
    initialData,
    staleTime: 5 * 60 * 1000, // 数据5分钟内不会被标记为过期
    retry: false,
    // 服务端不可用时立即在客户端重试一次
    refetchOnMount: initialUnavailable ? "always" : true,
  });

  const server = serverQuery.data;

  /**
   * 获取工具数据
   */
  const fetchTools = async (signal: AbortSignal): Promise<ServerTool[]> => {
    const response = await fetch(
      `/api/meta_info/get_tools?serverId=${encodeURIComponent(serverId)}`,
      { signal },
    );

    if (!response.ok) {
      throw new Error("工具加载失败");
    }

    const responseData = (await response.json()) as {
      code?: unknown;
      data?: { tools?: unknown; availability?: string };
    };
    if (responseData?.data?.availability === "incomplete") throw new Error("incomplete");
    if (responseData?.data?.availability === "missing") throw new Error("missing");
    const tools = responseData?.data?.tools;

    if (
      responseData?.code !== 0 ||
      !Array.isArray(tools) ||
      !tools.every(
        (tool) =>
          typeof tool?.name === "string" &&
          tool.name.trim().length > 0 &&
          (tool.description == null || typeof tool.description === "string") &&
          (tool.translation == null || typeof tool.translation === "string"),
      )
    ) {
      throw new Error("工具加载失败");
    }

    return tools;
  };

  // 使用 useQuery 请求工具数据
  const toolsQuery = useQuery({
    queryKey: ["toolsData", serverId],
    queryFn: ({ signal }) => fetchTools(signal),
    staleTime: 5 * 60 * 1000,
    retry: false,
    networkMode: "always",
    refetchOnWindowFocus: false,
    // 获取详情后再查工具，避免对不存在的服务发起请求。
    enabled: serverQuery.isSuccess,
  });

  // 返回首页
  const handleBackToHome = () => {
    router.push("/");
  };

  // 处理收藏
  const handleLikeToggle = () => {
    setIsLiked(!isLiked);
  };

  if (serverQuery.isPending) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="flex flex-col items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent"></div>
          <p className="mt-4 text-gray-600">正在加载服务详情...</p>
        </div>
      </div>
    );
  }

  if (serverQuery.isError && serverQuery.error.message !== "not_found") {
    return (
      <section className="mx-auto max-w-xl p-10 text-center">
        <p role="status">暂时无法加载服务详情。</p>
        <button className="mt-4 underline" onClick={() => void serverQuery.refetch()}>重试</button>
        <button className="ml-6 underline" onClick={handleBackToHome}>返回首页</button>
      </section>
    );
  }

  if (!server) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="flex flex-col items-center justify-center h-64 space-y-4">
          <Text size="5" weight="bold">
            未找到服务器
          </Text>
          <Text>抱歉，我们无法找到您请求的服务器。</Text>
          <button
            className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors"
            onClick={handleBackToHome}
          >
            返回首页
          </button>
        </div>
      </div>
    );
  }

  const matchesSource = !!children &&
    initialData?.server_id === server.server_id &&
    initialData?.qualified_name === server.qualified_name &&
    initialData?.display_name === server.display_name &&
    initialData?.package_url === server.package_url;

  return (
    <>
      {/* 结构化数据 JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: server.display_name,
            description: matchesSource && lessonSummary ? lessonSummary : server.description,
            url: `https://mcp-cn.com/server/${serverId}`,
            applicationCategory: "DeveloperApplication",
            publisher: {
              "@type": "Organization",
              name: "MCP Hub 中国",
            },
          }).replace(/</g, "\\u003c"),
        }}
      />

      <div className="min-h-[calc(100vh-105px)] bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 py-6 md:px-6">
          <Breadcrumb server={server} onBackToHome={handleBackToHome} />
          <ServerHeader
            server={server}
            heading={matchesSource ? lessonHeading : undefined}
            isLiked={isLiked}
            onLikeToggle={handleLikeToggle}
          />

          {matchesSource && activeTab === "overview" && (
            <a href="#field-guide" className="text-blue-700 underline">
              {lessonLabel}
            </a>
          )}
          <div className="mt-6 flex flex-col lg:flex-row gap-6">
            <TabsSection
              server={matchesSource && lessonSummary ? { ...server, description: lessonSummary } : server}
              toolsQuery={toolsQuery}
              activeTab={activeTab}
              onTabChange={setActiveTab}
            />
          </div>
          {matchesSource && activeTab === "overview" && children}
        </div>
      </div>
    </>
  );
};
