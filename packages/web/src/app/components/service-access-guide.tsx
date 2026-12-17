"use client";

import { ArrowUp, BookOpen, ChevronDown } from "lucide-react";

export const ServiceAccessGuide = () => {
  const handleReturnToSearch = () => {
    const searchInput = document.getElementById("service-search");
    if (!searchInput) return;

    searchInput.focus({ preventScroll: true });
    searchInput.scrollIntoView({ block: "center", behavior: "instant" });
  };

  return (
    <details className="group mt-6 w-full rounded-2xl border border-gray-200/60 bg-white/90 shadow-sm">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl p-5 transition-colors hover:bg-blue-50/50 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 sm:p-6 [&::-webkit-details-marker]:hidden">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <BookOpen className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1 break-words">
          <span className="block text-lg font-semibold text-gray-800">
            MCP 服务选择指南
          </span>
          <span className="mt-1 block text-sm text-gray-600">
            本地文件与远程数据库，该怎么选？
          </span>
        </span>
        <ChevronDown
          className="h-5 w-5 shrink-0 text-blue-600 group-open:rotate-180 motion-safe:transition-transform"
          aria-hidden="true"
        />
      </summary>

      <div className="grid grid-cols-1 gap-6 break-words border-t border-gray-100 p-5 leading-7 text-gray-600 sm:p-6 lg:grid-cols-2">
        <section className="lg:col-span-2">
          <h2 className="mb-2 text-lg font-semibold text-gray-800">
            本地还是远程？先看服务能否访问资料
          </h2>
          <p>
            在 MCP Hub China 选择服务时，先确认资料存在哪里，再看服务实际在哪里运行、能否从那里访问资料。即使你能在电脑上打开某个文件，远程服务默认也无法直接读取它。
          </p>
        </section>

        <section className="min-w-0 rounded-xl border border-blue-100/70 bg-blue-50/40 p-4 sm:p-5">
          <h2 className="mb-2 font-semibold text-gray-800">
            只在电脑上的文件：核对运行位置和允许访问的目录
          </h2>
          <p>
            选择能在这台电脑上本地运行的服务，并核对允许访问的目录。例如，要汇总「项目周报」文件夹里的文档，就只授权这个文件夹，不开放整个磁盘。只需阅读时，授予只读权限即可。
          </p>
        </section>

        <section className="min-w-0 rounded-xl border border-indigo-100/70 bg-indigo-50/40 p-4 sm:p-5">
          <h2 className="mb-2 font-semibold text-gray-800">
            远程资料库：核对网络可达性和只读授权
          </h2>
          <p>
            从 MCP 服务实际运行的环境确认能否连接数据库的地址和端口。你的电脑能连接，不代表服务也能连接。使用专用只读账号，只允许查询所需的表或视图，不授予写入或删除权限。
          </p>
        </section>

        <section className="lg:col-span-2">
          <h2 className="mb-2 text-lg font-semibold text-gray-800">
            回到服务搜索，按用途查找
          </h2>
          <p>
            要读取电脑上的文件，搜索「文件操作」；要查询远程资料库，搜索「数据库」。也可以直接选择搜索框下方对应的热门搜索词。
          </p>
          <button
            type="button"
            onClick={handleReturnToSearch}
            className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 font-medium text-white transition-colors hover:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
            返回服务搜索
          </button>
        </section>
      </div>
    </details>
  );
};
