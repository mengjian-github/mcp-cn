import type { Metadata } from "next";
import { FC, ReactNode } from "react";

export const metadata: Metadata = {
  title: "MCP Playground - MCP 在线体验与快速上手指南",
  description:
    "MCP Playground 提供 MCP 快速上手指南：了解什么是 MCP，如何把精选的 MCP 服务配置到 Claude Desktop 和 Cursor，并抢先了解在线体验环境。全部内容免费且开源。",
  alternates: {
    canonical: "/playground",
  },
  openGraph: {
    type: "website",
    locale: "zh_CN",
    url: "https://mcp-cn.com/playground",
    title: "MCP Playground - MCP 在线体验与快速上手指南",
    description:
      "MCP Playground 提供 MCP 快速上手指南：了解什么是 MCP，如何把精选的 MCP 服务配置到 Claude Desktop 和 Cursor，并抢先了解在线体验环境。全部内容免费且开源。",
    siteName: "MCP Hub 中国",
  },
};

const PlaygroundLayout: FC<{ children: ReactNode }> = ({ children }) => {
  return children;
};

export default PlaygroundLayout;
