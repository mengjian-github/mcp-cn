"use client";

import Link from "next/link";

const SEARCH_INPUT_ID = "homepage-server-search";
const FILESYSTEM_UPSTREAM_INSTALLATION_URL =
  "https://github.com/modelcontextprotocol/servers/tree/main/src/filesystem#usage-with-claude-desktop";

interface PublisherVerificationGuideProps {
  serverId: number;
  displayName: string;
  publisher: string;
  packageName: string;
  packageUrl: string;
}

/**
 * 发布者与安装包核对指南。
 * 示例数据只来自首页已经加载的目录记录，不根据包名 scope 推断发布者。
 */
export function PublisherVerificationGuide({
  serverId,
  displayName,
  publisher,
  packageName,
  packageUrl,
}: PublisherVerificationGuideProps) {
  const returnToSearch = () => {
    const input = document.getElementById(SEARCH_INPUT_ID);
    if (!(input instanceof HTMLInputElement)) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    input.scrollIntoView({
      block: "center",
      behavior: reduceMotion ? "auto" : "smooth",
    });
    input.focus({ preventScroll: true });
  };

  return (
    <section
      aria-label="发布者与安装包核对指南"
      className="relative z-10 min-w-0 border-t border-gray-200/40 bg-white/70 backdrop-blur-sm"
    >
      <div className="mx-auto w-full min-w-0 max-w-7xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
        <section
          aria-labelledby="publisher-verification-title"
          className="min-w-0 rounded-xl border border-gray-200/60 bg-white/90 p-5 shadow-sm sm:p-6"
        >
          <h2
            id="publisher-verification-title"
            className="text-xl font-semibold text-gray-900 [overflow-wrap:anywhere]"
          >
            同名服务先看谁发布
          </h2>
          <div className="mt-3 min-w-0 space-y-3 text-sm leading-6 text-gray-600 [overflow-wrap:anywhere] sm:text-base sm:leading-7">
            <p>
              名称相同或相近不等于同一个项目。先打开目录详情核对“MCP
              服务开发者”，再对照上游项目的维护方和仓库归属，同时检查完整安装包名。
            </p>
            <p>
              不要只凭显示名称、搜索排序或包名的 scope 认定发布者。scope
              是包名的一部分，不能单独证明目录记录与官方项目属于同一发布方；信息不一致时，先暂停安装并查明来源。
            </p>
          </div>
        </section>

        <section
          aria-labelledby="filesystem-package-title"
          className="min-w-0 rounded-xl border border-blue-100 bg-blue-50/50 p-5 shadow-sm sm:p-6"
        >
          <h2
            id="filesystem-package-title"
            className="text-xl font-semibold text-gray-900 [overflow-wrap:anywhere]"
          >
            实例：从项目说明核对安装包名
          </h2>
          <div className="mt-3 min-w-0 space-y-4 text-sm leading-6 text-gray-600 [overflow-wrap:anywhere] sm:text-base sm:leading-7">
            <p>
              以本页目录中的 Filesystem（文件系统）记录为例。以下服务名、发布者和包地址均取自该条目录记录：
            </p>

            <dl className="min-w-0 space-y-3 rounded-lg border border-blue-100 bg-white/90 p-4">
              <div className="min-w-0">
                <dt className="font-medium text-gray-500">目录服务名</dt>
                <dd className="mt-1 font-semibold text-gray-900 [overflow-wrap:anywhere]">
                  {displayName}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="font-medium text-gray-500">目录记录的发布者</dt>
                <dd className="mt-1 font-semibold text-gray-900 [overflow-wrap:anywhere]">
                  {publisher}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="font-medium text-gray-500">需要逐字符核对的安装包名</dt>
                <dd className="mt-1 min-w-0">
                  <a
                    href={packageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block max-w-full font-semibold text-blue-700 underline decoration-blue-300 underline-offset-2 hover:text-blue-800"
                  >
                    <code className="whitespace-normal break-all [overflow-wrap:anywhere]">
                      {packageName}
                    </code>
                  </a>
                </dd>
              </div>
            </dl>

            <p>
              打开{" "}
              <a
                href={FILESYSTEM_UPSTREAM_INSTALLATION_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-blue-700 underline decoration-blue-300 underline-offset-2 hover:text-blue-800"
              >
                Filesystem 官方上游安装与配置说明
              </a>
              ，核对其中安装配置使用的完整包名是否为{" "}
              <code className="whitespace-normal break-all rounded bg-white/80 px-1 py-0.5 text-gray-800 [overflow-wrap:anywhere]">
                {packageName}
              </code>
              ，并同时核对项目维护方与目录详情的发布者。只复制名称的一部分，可能找到同名但并非同一项目的包。
            </p>

            <p>
              在首页现有搜索框粘贴这个完整包名，预期结果中应出现“{displayName}”，且结果卡片展示的包名与上述标识完全一致。结果卡片不展示发布者字段，因此还需{" "}
              <Link
                href={`/server/${serverId}`}
                className="font-medium text-blue-700 underline decoration-blue-300 underline-offset-2 hover:text-blue-800"
              >
                打开这条目录详情
              </Link>
              ，将“MCP 服务开发者”记录“{publisher}”与上游项目维护方核对，而不是把卡片上的名称当作发布者信息。
            </p>
          </div>
        </section>

        <section
          aria-labelledby="return-to-directory-title"
          className="min-w-0 rounded-xl border border-gray-200/60 bg-white/90 p-5 shadow-sm sm:p-6"
        >
          <h2
            id="return-to-directory-title"
            className="text-xl font-semibold text-gray-900 [overflow-wrap:anywhere]"
          >
            回到目录查找已核对的服务
          </h2>
          <div className="mt-3 min-w-0 space-y-4 text-sm leading-6 text-gray-600 [overflow-wrap:anywhere] sm:text-base sm:leading-7">
            <p>
              回到本页唯一的服务搜索框，输入或粘贴已经核对的完整包名，再检查实际结果的服务名、包名和详情页发布者。下面的操作只滚动并聚焦现有输入框，不会改写当前搜索词、目录状态或新增另一套搜索。
            </p>
            <button
              type="button"
              onClick={returnToSearch}
              className="inline-flex min-h-11 max-w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 [overflow-wrap:anywhere]"
            >
              回到现有搜索框核对 Filesystem
            </button>
          </div>
        </section>
      </div>
    </section>
  );
}
