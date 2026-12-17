interface McpAccessGuideProps {
  onSearch: (keyword: string) => void;
}

export function McpAccessGuide({ onSearch }: McpAccessGuideProps) {
  return (
    <details className="mt-6 w-full min-w-0 break-words rounded-2xl border border-blue-100 bg-white/90 shadow-sm">
      <summary className="list-item cursor-pointer rounded-2xl px-5 py-5 text-base font-semibold text-gray-800 marker:text-blue-600 hover:text-blue-700 sm:px-8 sm:text-lg">
        MCP 服务选择指南：本地文件与远程数据库
      </summary>

      <div className="grid min-w-0 grid-cols-1 gap-6 border-t border-gray-100 p-5 text-sm leading-7 text-gray-600 sm:p-8 sm:text-base lg:grid-cols-2">
        <section className="min-w-0 lg:col-span-2">
          <h2 className="mb-2 text-base font-semibold text-gray-800 sm:text-lg">
            本地还是远程？先看服务能否访问资料
          </h2>
          <p>
            在 MCP Hub 中国（MCP Hub China）选择服务时，先确认 MCP 服务在哪里运行，以及它能否访问你要使用的资料。判断依据是服务的运行环境和访问权限，而不只是客户端装在哪里。即使客户端运行在你的电脑上，远程服务也不能默认读取本机文件。
          </p>
        </section>

        <section className="min-w-0 rounded-xl border border-blue-100/70 bg-blue-50/50 p-4 sm:p-5">
          <h2 className="mb-2 text-base font-semibold text-gray-800 sm:text-lg">
            只在电脑上的文件：核对运行位置和允许访问的目录
          </h2>
          <p>
            例如，要汇总只保存在电脑上的会议记录，优先选择能在这台电脑上运行的文件服务。核对服务实际运行的位置和允许访问的目录，只开放存放会议记录的文件夹，不要开放整个磁盘。
          </p>
          <p className="mt-3">
            按最小权限原则配置访问范围。只需阅读和总结时，使用只读权限，不授予写入或删除权限。
          </p>
        </section>

        <section className="min-w-0 rounded-xl border border-indigo-100/70 bg-indigo-50/50 p-4 sm:p-5">
          <h2 className="mb-2 text-base font-semibold text-gray-800 sm:text-lg">
            远程资料库：核对网络可达性和只读授权
          </h2>
          <p>
            例如，要查询公司数据库中的销售报表，先确认从 MCP 服务所在的网络能否连接到数据库的地址和端口。如果数据库仅限内网访问，应选择能在获准访问该内网的环境中运行的服务。
          </p>
          <p className="mt-3">
            使用专用的只读账号，只授予查询所需数据库、表或视图的权限，不授予写入、删除或管理权限。
          </p>
        </section>

        <section className="min-w-0 lg:col-span-2">
          <h2 className="mb-2 text-base font-semibold text-gray-800 sm:text-lg">
            回到服务搜索，按用途查找
          </h2>
          <p>
            选择下方用途，回到首页搜索区查找相关服务，再查看服务详情中的运行方式和权限要求。
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            {["文件操作", "数据库"].map((keyword) => (
              <button
                key={keyword}
                type="button"
                onClick={() => onSearch(keyword)}
                className="min-h-11 rounded-xl border border-blue-200/60 bg-blue-50 px-5 py-2 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-100"
              >
                {keyword}
              </button>
            ))}
          </div>
        </section>
      </div>
    </details>
  );
}
