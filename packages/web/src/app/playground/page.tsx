import type { Metadata } from "next";
import { DirectoryReading } from "../learn/reading";
import { PaperLab } from "./paper-lab";

const title = "MCP Playground · 用图书馆练习工具调用与结果判读 - MCP Hub 中国";
const description = "MCP Playground。切换四张离线练习卡，比较成功、空结果、缺少参数和权限不足。对照协议理解工具发现与响应。在线调试尚未开放。";
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/playground" },
  openGraph: { title, description, url: "https://mcp-cn.com/playground" },
  twitter: { title, description },
};

export default function PlaygroundPage() {
  return (
    <div className="mx-auto min-w-0 max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">MCP Playground</h1>
      <p className="my-4 max-w-3xl text-slate-700">
        用一座虚构的图书馆练习工具选择、请求和结果判读。所有练习在当前页面完成，在线服务调试尚未开放。
        <a href="/" className="text-blue-700 underline">返回服务目录</a>
      </p>
      <PaperLab />
      <DirectoryReading area="playground" />
    </div>
  );
}
