import type { Metadata } from "next";
import type { ReactNode } from "react";

const description =
  "了解什么是 MCP，并通过本页的中文快速上手教程，在 Claude Desktop 和 Cursor 中配置、连接和验证 MCP 服务。MCP Hub 免费开源，在线交互沙盒正在开发中。";

export const metadata: Metadata = {
  title: "MCP Playground - MCP 在线体验与快速上手指南",
  description,
  alternates: {
    canonical: "/playground",
  },
  openGraph: {
    url: "https://mcp-cn.com/playground",
    title: "MCP Playground - MCP 在线体验与快速上手指南",
    description,
  },
};

export default function PlaygroundLayout({ children }: { children: ReactNode }) {
  return children;
}
