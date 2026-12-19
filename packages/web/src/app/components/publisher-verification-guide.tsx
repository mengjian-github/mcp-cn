import type { ServerInfo } from "@/schema";
import { getPackageName } from "@/utils";
import { ArrowUp, ExternalLink } from "lucide-react";

const filesystemPackage = "@modelcontextprotocol/server-filesystem";
const filesystemUrl = `https://www.npmjs.com/package/${filesystemPackage}`;

interface PublisherVerificationGuideProps {
  servers: ServerInfo[];
  onReturnToSearch: () => void;
}

export const PublisherVerificationGuide = ({
  servers,
  onReturnToSearch,
}: PublisherVerificationGuideProps) => {
  // 使用完整目录，不让当前搜索词改变实例所引用的条目。
  const matches = servers.filter(
    (server) =>
      server.display_name === "文件系统" &&
      server.package_url === filesystemUrl,
  );
  const listing = matches.length === 1 ? matches[0] : undefined;
  const listedPackage = listing && getPackageName(listing.package_url);

  return (
    <article className="mx-auto mt-12 w-full max-w-4xl px-4 sm:px-6 [overflow-wrap:anywhere]">
      <div className="divide-y divide-gray-200 rounded-2xl border border-gray-200 bg-white px-5 shadow-sm sm:px-10">
        <section className="py-7 sm:py-9">
          <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">
            同名服务先看谁发布
          </h2>
          <p className="mt-3 leading-7 text-gray-700">
            名称相同，不代表来源相同。先看首页卡片上的包名，再打开服务详情，查看「MCP 服务开发者」。到 npm 核对准备安装的版本由谁发布，并与项目公布的发布信息比对。
          </p>
          <p className="mt-3 leading-7 text-gray-700">
            目录开发者与 npm 发布者可能不同。包名中以 @ 开头、斜杠之前的部分是作用域，不能仅凭它认定发布者身份。
          </p>
        </section>

        <section className="py-7 sm:py-9">
          <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">
            实例：从项目说明核对安装包名
          </h2>
          <p className="mt-3 leading-7 text-gray-700">
            打开
            <a
              href="https://github.com/modelcontextprotocol/servers/blob/main/src/filesystem/README.md#npx"
              target="_blank"
              rel="noopener noreferrer"
              className="mx-1 font-medium text-blue-700 underline underline-offset-4 hover:text-blue-900"
            >
              Filesystem 官方安装说明
              <ExternalLink aria-hidden="true" className="ml-1 inline h-4 w-4" />
            </a>
            ，找到 npx 配置中 args 里的完整包名。不要把 -y 选项或允许访问的目录路径当成包名的一部分。
          </p>

          <dl className="mt-5 space-y-4 rounded-xl border border-blue-100 bg-blue-50/60 p-4 sm:p-5">
            <div>
              <dt className="text-sm font-medium text-gray-600">项目说明中的安装包名</dt>
              <dd className="mt-1">
                <code className="whitespace-normal font-mono text-sm font-semibold leading-6 text-blue-900 sm:text-base">
                  {filesystemPackage}
                </code>
              </dd>
            </div>
            {listing && listedPackage ? (
              <>
                <div>
                  <dt className="text-sm font-medium text-gray-600">
                    首页目录「{listing.display_name}」的包名
                  </dt>
                  <dd className="mt-1">
                    <code className="whitespace-normal font-mono text-sm font-semibold leading-6 text-gray-900 sm:text-base">
                      {listedPackage}
                    </code>
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-600">目录开发者</dt>
                  <dd className="mt-1 font-medium text-gray-900">
                    {listing.creator?.trim() || "目录未注明，请先核实来源"}
                  </dd>
                </div>
              </>
            ) : (
              <div>
                <dt className="text-sm font-medium text-gray-600">首页目录</dt>
                <dd className="mt-1 text-gray-800">
                  当前目录无法唯一确认对应条目，请先核实来源，不要仅凭名称安装。
                </dd>
              </div>
            )}
          </dl>

          <p className="mt-4 leading-7 text-gray-700">
            逐字比对作用域、斜杠和后面的包名，连字符也不能省略。再到
            <a
              href={`${filesystemUrl}?activeTab=versions`}
              target="_blank"
              rel="noopener noreferrer"
              className="mx-1 font-medium text-blue-700 underline underline-offset-4 hover:text-blue-900"
            >
              npm 版本记录
              <ExternalLink aria-hidden="true" className="ml-1 inline h-4 w-4" />
            </a>
            核对发布者。包名不一致，或无法确认发布者与项目的关系时，先不要安装。
          </p>
        </section>

        <section className="py-7 sm:py-9">
          <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">
            回到目录查找已核对的服务
          </h2>
          <p className="mt-3 leading-7 text-gray-700">
            在首页搜索「文件系统」，对照上面的完整包名选择结果。点开卡片查看开发者和安装指南，再决定是否安装。
          </p>
          <button
            type="button"
            onClick={onReturnToSearch}
            className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 font-medium text-white transition-colors hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
          >
            <ArrowUp aria-hidden="true" className="h-4 w-4" />
            返回首页搜索框
          </button>
        </section>
      </div>
    </article>
  );
};
