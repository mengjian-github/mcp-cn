"use client";

import Link from "next/link";
import { FC } from "react";

interface McpAccessGuideProps {
  /** 复用首页现有搜索状态：按用途关键词查找服务 */
  onSearchByPurpose: (keyword: string) => void;
}

/**
 * 本地与远程 MCP 折叠指南：使用原生 details/summary，默认收起，
 * 服务端可渲染、键盘可操作。内容按指定顺序呈现四个章节，
 * 判断依据是 MCP 服务运行环境能否访问目标资料，而非客户端位置。
 */
export const McpAccessGuide: FC<McpAccessGuideProps> = ({
  onSearchByPurpose,
}) => {
  return (
    <section
      aria-label="本地与远程 MCP 接入指南"
      className="relative z-10 border-t border-gray-200/40 bg-white/70 backdrop-blur-sm"
    >
      <div className="w-full max-w-7xl mx-auto px-4 py-8 sm:px-6 sm:py-10">
        <details className="group max-w-full min-w-0 rounded-xl border border-gray-200/60 bg-white/90 shadow-sm">
          <summary className="flex min-w-0 cursor-pointer list-none items-center gap-3 p-5 text-lg font-semibold text-gray-800 [overflow-wrap:anywhere] transition-colors hover:text-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:p-6">
            <span
              aria-hidden="true"
              className="shrink-0 text-blue-600 transition-transform group-open:rotate-90"
            >
              ▸
            </span>
            本地还是远程？先看服务能否访问资料
          </summary>
          <div className="min-w-0 space-y-6 px-5 pb-6 text-sm leading-6 text-gray-600 [overflow-wrap:anywhere] sm:px-6 sm:text-base">
            <p>
              选择 MCP 服务时，关键不是你在哪里使用它，而是服务所在的运行环境能否访问目标资料。
              判断前先确认两点：MCP 服务运行在哪里（你的电脑还是远程服务器），以及它需要访问的资料存放在哪里。
              下面分两种常见情况说明需要核对的内容。
            </p>

            <div className="min-w-0 rounded-lg border border-blue-100 bg-blue-50/50 p-4">
              <h3 className="mb-2 text-base font-semibold text-gray-800 sm:text-lg">
                只在电脑上的文件：核对运行位置和允许访问的目录
              </h3>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  确认 MCP 服务运行在你的电脑本地，只有本地运行才能直接读取本机文件；远程服务默认不能访问你电脑上的文件。
                </li>
                <li>
                  核对允许访问的目录范围：只授权存放资料的具体文件夹，避免把整个磁盘或系统目录交给服务。
                </li>
                <li>
                  遵循最小权限原则：只开启读取或写入中真正需要的权限，用不到的能力就不要授权。
                </li>
              </ul>
            </div>

            <div className="min-w-0 rounded-lg border border-blue-100 bg-blue-50/50 p-4">
              <h3 className="mb-2 text-base font-semibold text-gray-800 sm:text-lg">
                远程资料库：核对网络可达性和只读授权
              </h3>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  核对网络可达性：确认运行环境能连通资料库地址（内网库需在同一网络，公网库需放行对应端口）。
                </li>
                <li>
                  使用只读账号连接：为 MCP 服务单独创建只读账号，把授权范围限定到需要查询的库和表。
                </li>
                <li>
                  明确授权边界：只授予查询所需的表和字段权限，写入、删改等能力默认不开启。
                </li>
              </ul>
            </div>

            <div className="min-w-0">
              <h3 className="mb-2 text-base font-semibold text-gray-800 sm:text-lg">
                回到服务搜索，按用途查找
              </h3>
              <p className="mb-3">
                访客可回到首页现有服务搜索区，按文件操作或数据库用途查找服务：
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onSearchByPurpose("文件操作")}
                  className="min-h-10 rounded-lg bg-blue-50 px-4 py-2 text-sm font-medium text-blue-800 transition-colors hover:bg-blue-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  查找「文件操作」服务
                </button>
                <button
                  type="button"
                  onClick={() => onSearchByPurpose("数据库")}
                  className="min-h-10 rounded-lg bg-blue-50 px-4 py-2 text-sm font-medium text-blue-800 transition-colors hover:bg-blue-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  查找「数据库」服务
                </button>
              </div>
            </div>
          </div>
        </details>
        <p className="mt-4 text-sm leading-6 text-gray-600 [overflow-wrap:anywhere]">
          想在不同 MCP 市场之间按用途、托管方式和上手门槛做选择？先阅读{" "}
          <Link
            href="/mcp-market"
            className="font-medium text-blue-700 underline decoration-blue-300 underline-offset-4 transition-colors hover:text-blue-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            MCP 市场选型指南
          </Link>
          ，再回来按用途查找服务。
        </p>
      </div>
    </section>
  );
};
