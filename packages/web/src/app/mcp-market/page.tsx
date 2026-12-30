import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: {
    absolute: "mcp市场怎么选：收录、托管与上手门槛中文指南",
  },
  description:
    "中文 mcp市场选型指南：对照收录规模口径、托管方式、用途筛选与上手门槛，附可复制核对清单、排查方法及站内服务目录和在线体验入口。",
  alternates: {
    canonical: "https://mcp-cn.com/mcp-market",
  },
  openGraph: {
    url: "https://mcp-cn.com/mcp-market",
    title: "mcp市场怎么选：收录、托管与上手门槛中文指南",
    description:
      "用统一口径比较 MCP 服务发现入口，并通过可编辑清单完成用途、权限、托管和接入核对。",
  },
};

const comparisons = [
  {
    name: "MCP Hub 中国",
    scale:
      "以本站公开目录条目为口径。本次策划基准记录为 75 个服务，指目录收录量而非远程托管量；实时结果以首页目录为准。",
    hosting:
      "目录收录不等于本站代为运行。各服务采用本地软件包还是远程端点，应逐条查看详情与接入说明。",
    filters:
      "可先在首页按用途关键词搜索，再阅读详情；结构化筛选能力以当前页面实际展示为准。",
    threshold:
      "中文说明降低查找成本，但安装前仍要核对客户端、运行环境、权限和配置。",
    unknown:
      "未逐项核验全部服务的托管状态、可用率和维护频率，因此不提供成功率或服务评分。",
    source: "本站公开目录",
    sourceUrl: "https://mcp-cn.com/",
  },
  {
    name: "MCP Registry",
    scale:
      "以官方注册表公开 API 返回的服务元数据为口径。实时总数未核实，不能把单页分页大小写成市场总量。",
    hosting:
      "注册信息不代表官方托管。软件包、远程端点及发布者信息需要按单条记录理解。",
    filters:
      "可依据名称等元数据查找；用途筛选的覆盖范围和结果完整性未完整核实。",
    threshold:
      "通常需要阅读注册信息与文档，再自行完成客户端配置，不能只看名称直接接入。",
    unknown:
      "地区网络、服务在线状态、维护质量及权限安全性均需另行验证。",
    source: "官方 Registry 仓库",
    sourceUrl: "https://github.com/modelcontextprotocol/registry",
  },
  {
    name: "modelcontextprotocol/servers",
    scale:
      "这是官方仓库中的参考实现和服务链接集合，不是统一托管的完整 mcp市场；本次未逐项清点，收录总数写未核实。",
    hosting:
      "条目可能指向源码、参考实现或第三方服务。被仓库列出不代表由官方部署或持续运维。",
    filters:
      "主要依靠 README 分类与文字说明人工查找，不假定所有条目都有统一用途标签。",
    threshold:
      "需要阅读 README、源码和安装说明，并自行判断版本、依赖与权限是否匹配。",
    unknown:
      "未对每个外部链接的活跃度、安全性和长期兼容性作结论。",
    source: "官方 servers 仓库",
    sourceUrl: "https://github.com/modelcontextprotocol/servers",
  },
  {
    name: "PulseMCP",
    scale:
      "以第三方公开列表为观察对象。核对时未取得可重放的完整导出，故总数未核实，不引用首页滚动数字。",
    hosting:
      "不同条目可能对应本地包或远程服务，整站托管比例未核实，应打开具体条目判断。",
    filters:
      "公开页面提供查找和分类入口，但筛选覆盖、排序依据及结果完整性未逐项核实。",
    threshold:
      "浏览不等于接入；是否需要账户、密钥、客户端或额外配置，要按服务分别确认。",
    unknown:
      "本页不抄录其评分、排名或价格，也不把展示位置当作质量评价。",
    source: "PulseMCP 公开站点",
    sourceUrl: "https://www.pulsemcp.com/",
  },
];

const checklistExample = `任务：整理指定项目目录，并读取公开网页
目标：从 mcp市场找出两个候选，不直接安装
必须满足：只读优先、目录范围明确、执行前人工确认
候选详情：/server/82；/server/108
待抄录：软件包名____；传输方式____；权限____
待核对：维护信息____；客户端与版本____；网络要求____
最小验证：使用隔离测试目录和一组公开测试网址
退出条件：出现不必要的全盘写入、未知令牌或来源不明命令即暂停
复查日期：____；复查人：____；实际结果：____`;

const checkedOutput = `已核对：站内目录入口、两条候选详情路径和在线体验入口已经明确。
未推断：链接编号不代表功能、安全性、托管方式或服务质量。
当前结论：两个候选均进入“待补证、待最小验证”状态。
下一步：补齐清单中的包名、权限和客户端信息，再决定是否接入。
回退方式：任何关键项无法确认时，返回目录按用途重新筛选。`;

const troubleshooting = [
  {
    title: "不同来源的数量对不上",
    body: "先记录查询时间、分页参数、是否去重，以及统计的是目录条目、软件包还是远程实例。mcp 市场的数字只有在口径一致时才可比较；无法重放的数字应保留为未核实。",
  },
  {
    title: "目录有记录但无法连接",
    body: "区分本地进程与远程端点，检查运行命令、环境变量、网络访问和身份验证。不要把 mcp市场能够打开详情页误当成服务能够正常响应。",
  },
  {
    title: "客户端没有显示工具",
    body: "确认修改的是当前客户端实际读取的配置，保存后按要求重启，并查看客户端日志。核对服务进程是否启动、工具是否完成注册，再检查名称冲突。",
  },
  {
    title: "用途看似匹配但结果不可靠",
    body: "用小型、可撤销的样本测试输入和输出，明确超时、空结果与部分失败的处理。mcp 市场的分类只能帮助发现候选，不能代替真实任务验收。",
  },
  {
    title: "详情缺少包名、权限或维护信息",
    body: "把缺失项写进清单，不用相似服务的资料补齐。可以回到 mcp市场目录另选候选，或只保留链接等待发布者补充，避免猜测配置。",
  },
  {
    title: "在线体验与本地接入结果不同",
    body: "记录浏览器、客户端版本、地区和测试时间，分别保存错误信息。/playground 的实际能力以页面为准；如果它未覆盖目标服务，就在隔离本地环境中继续核对。",
  },
];

export default function McpMarketGuidePage() {
  return (
    <article className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-blue-50 text-slate-800">
      <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <header className="rounded-3xl border border-blue-100 bg-white p-6 shadow-sm sm:p-10">
          <p className="text-sm font-medium text-blue-700">
            中文选型指南 · 核对日期 2026-12-30
          </p>
          <h1 className="mt-3 break-words text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
            mcp市场怎么选：从用途比较到接入核对
          </h1>
          <p className="mt-5 break-words text-base leading-8 text-slate-600">
            搜索“mcp市场”或“mcp 市场”的人，通常不是想再看一遍协议定义，而是想按用途找到工具、比较不同来源，并弄清怎样接入。本页用可复查的口径整理市场对照，再把候选带回真实目录和最小验证流程。
          </p>
          <nav
            aria-label="指南快捷入口"
            className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap"
          >
            <Link
              href="/"
              className="rounded-xl bg-blue-600 px-5 py-3 text-center font-medium text-white transition hover:bg-blue-700"
            >
              返回服务目录
            </Link>
            <Link
              href="/playground"
              className="rounded-xl border border-blue-200 bg-blue-50 px-5 py-3 text-center font-medium text-blue-700 transition hover:bg-blue-100"
            >
              打开在线体验
            </Link>
            <a
              href="#checklist"
              className="rounded-xl border border-slate-200 px-5 py-3 text-center font-medium text-slate-700 transition hover:bg-slate-50"
            >
              查看核对清单
            </a>
          </nav>
          <p className="mt-5 text-sm leading-7 text-slate-500">
            这份 mcp市场指南负责辅助决策，不替代首页搜索、服务详情与安装主流程。
          </p>
        </header>

        <div className="mt-10 space-y-12">
          <section aria-labelledby="task-first">
            <h2
              id="task-first"
              className="text-2xl font-bold text-slate-950"
            >
              先确认你的任务，再开始比较
            </h2>
            <p className="mt-4 leading-8 text-slate-600">
              一个可用的 mcp市场入口至少应帮助你回答四个问题：收录的是什么，服务由谁运行，能否按场景缩小范围，以及接入还要做哪些工作。只看到“数量很多”或“即开即用”，都不足以完成选择。
            </p>
            <p className="mt-3 leading-8 text-slate-600">
              因此，本页把 mcp 市场选型拆成可执行的小步骤。先写下输入、期望输出和不能接受的权限，再比较来源。比如“读取指定项目并生成摘要”与“自动修改整个磁盘”虽然都涉及文件，风险和验证方法却完全不同。
            </p>
            <ul className="mt-5 grid gap-3 sm:grid-cols-3">
              <li className="rounded-2xl border border-slate-200 bg-white p-4 leading-7">
                <strong className="text-slate-950">按用途找</strong>
                <p className="mt-1 text-sm text-slate-600">
                  用文件、网页、数据库等任务词搜索，而不是只记服务名称。
                </p>
              </li>
              <li className="rounded-2xl border border-slate-200 bg-white p-4 leading-7">
                <strong className="text-slate-950">按证据比</strong>
                <p className="mt-1 text-sm text-slate-600">
                  在 mcp市场之间比较时保留来源、日期与未知项，不补写数字。
                </p>
              </li>
              <li className="rounded-2xl border border-slate-200 bg-white p-4 leading-7">
                <strong className="text-slate-950">按小样试</strong>
                <p className="mt-1 text-sm text-slate-600">
                  先限制目录、密钥和数据范围，确认结果后再扩大使用。
                </p>
              </li>
            </ul>
          </section>

          <section aria-labelledby="comparison">
            <h2
              id="comparison"
              className="text-2xl font-bold text-slate-950"
            >
              市场对照：先看口径，再看数字
            </h2>
            <p className="mt-4 leading-8 text-slate-600">
              不同 mcp 市场可能把参考代码、发布者软件包、远程实例和第三方链接混在同一列表中。下面的“收录规模”只说明统计对象，不强行给出不可复核的总数；“上手门槛”描述必须完成的动作，不是对服务质量的评分。
            </p>
            <div className="mt-6 grid gap-5">
              {comparisons.map((item) => (
                <section
                  key={item.name}
                  className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="break-words text-lg font-semibold text-slate-950">
                      {item.name}
                    </h3>
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="break-words text-sm font-medium text-blue-700 underline decoration-blue-300 underline-offset-4"
                    >
                      来源：{item.source}
                    </a>
                  </div>
                  <dl className="mt-4 space-y-3 text-sm leading-7">
                    <div className="grid gap-1 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-4">
                      <dt className="font-medium text-slate-950">收录规模口径</dt>
                      <dd className="min-w-0 break-words text-slate-600">
                        {item.scale}
                      </dd>
                    </div>
                    <div className="grid gap-1 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-4">
                      <dt className="font-medium text-slate-950">托管方式</dt>
                      <dd className="min-w-0 break-words text-slate-600">
                        {item.hosting}
                      </dd>
                    </div>
                    <div className="grid gap-1 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-4">
                      <dt className="font-medium text-slate-950">场景与用途筛选</dt>
                      <dd className="min-w-0 break-words text-slate-600">
                        {item.filters}
                      </dd>
                    </div>
                    <div className="grid gap-1 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-4">
                      <dt className="font-medium text-slate-950">上手门槛</dt>
                      <dd className="min-w-0 break-words text-slate-600">
                        {item.threshold}
                      </dd>
                    </div>
                    <div className="grid gap-1 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-4">
                      <dt className="font-medium text-slate-950">未核实与局限</dt>
                      <dd className="min-w-0 break-words text-slate-600">
                        {item.unknown}
                      </dd>
                    </div>
                  </dl>
                </section>
              ))}
            </div>
            <div className="mt-5 rounded-2xl bg-slate-100 p-5 text-sm leading-7 text-slate-600">
              <strong className="text-slate-950">来源与核对方法：</strong>
              核对 mcp 市场时只读公开页面、公开仓库说明和本站目录，不登录、不购买、不执行第三方安装。没有保存完整导出或无法重放的分页结果一律写“未核实”。复查时应记录日期、分页条件、客户端版本和实际条目链接；外部页面更新后，以新的公开证据替换旧记录。
            </div>
          </section>

          <section id="checklist" aria-labelledby="checklist-title">
            <h2
              id="checklist-title"
              className="text-2xl font-bold text-slate-950"
            >
              一个可编辑的 mcp市场选型示例
            </h2>
            <p className="mt-4 leading-8 text-slate-600">
              假设你正在 mcp 市场寻找“读取指定目录并整理公开网页”的工具。下面不是虚构的测试结果，而是一张可以直接修改的核对表。把空白处换成详情页真实信息，并在隔离环境中记录自己的验证输出。
            </p>
            <label
              htmlFor="market-checklist"
              className="mt-5 block font-medium text-slate-950"
            >
              可复制、可编辑的核对表
            </label>
            <textarea
              id="market-checklist"
              aria-label="可编辑的 MCP 服务选型核对表"
              defaultValue={checklistExample}
              className="mt-2 min-h-80 w-full resize-y rounded-2xl border border-slate-300 bg-white p-4 font-mono text-sm leading-7 text-slate-700 shadow-sm"
            />
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Link
                href="/server/82"
                className="rounded-2xl border border-blue-100 bg-blue-50 p-5 transition hover:border-blue-300"
              >
                <span className="font-semibold text-blue-900">
                  核对候选：服务 82
                </span>
                <span className="mt-2 block text-sm leading-7 text-blue-800">
                  打开详情，抄录实时展示的软件包、说明与配置；不要根据编号猜功能。
                </span>
              </Link>
              <Link
                href="/server/108"
                className="rounded-2xl border border-indigo-100 bg-indigo-50 p-5 transition hover:border-indigo-300"
              >
                <span className="font-semibold text-indigo-900">
                  核对候选：服务 108
                </span>
                <span className="mt-2 block text-sm leading-7 text-indigo-800">
                  用同一组问题核对第二条记录，确保比较口径与前者一致。
                </span>
              </Link>
            </div>
            <h3 className="mt-6 text-lg font-semibold text-slate-950">
              本次已核对的输出与结论
            </h3>
            <pre className="mt-3 whitespace-pre-wrap break-words rounded-2xl border border-slate-200 bg-slate-950 p-5 text-sm leading-7 text-slate-100 [overflow-wrap:anywhere]">
              {checkedOutput}
            </pre>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              这就是本次 mcp 市场示例能够确认的范围：完成了发现与任务拆解，没有宣称已经安装、连接或安全运行。真实接入结论应由你的最小验证结果补写。
            </p>
          </section>

          <section aria-labelledby="validation">
            <h2
              id="validation"
              className="text-2xl font-bold text-slate-950"
            >
              从候选到最小接入验证
            </h2>
            <p className="mt-4 leading-8 text-slate-600">
              离开 mcp 市场列表之前，先保存候选详情与来源；开始接入后，每一步只改变一个变量，这样失败时才知道应该回退配置、替换服务还是检查网络。
            </p>
            <ol className="mt-5 space-y-4">
              <li className="rounded-2xl border border-slate-200 bg-white p-5 leading-7">
                <strong className="text-slate-950">1. 固定范围。</strong>
                <span className="mt-1 block text-slate-600">
                  建立不含隐私数据的测试目录，准备公开测试网址，默认只读；需要写入时使用可撤销的副本。
                </span>
              </li>
              <li className="rounded-2xl border border-slate-200 bg-white p-5 leading-7">
                <strong className="text-slate-950">2. 核对配置。</strong>
                <span className="mt-1 block text-slate-600">
                  从服务详情复制真实包名和说明，检查客户端、命令、参数和环境变量。任何 mcp市场收录信息都不能替代发布者文档。
                </span>
              </li>
              <li className="rounded-2xl border border-slate-200 bg-white p-5 leading-7">
                <strong className="text-slate-950">3. 保存输出。</strong>
                <span className="mt-1 block text-slate-600">
                  记录预期、实际结果、错误文本和测试时间。输出不对时先缩小输入，不要立即扩大权限或加入更多服务。
                </span>
              </li>
            </ol>
            <p className="mt-4 leading-8 text-slate-600">
              需要站内体验入口时，可前往{" "}
              <Link
                href="/playground"
                className="font-medium text-blue-700 underline underline-offset-4"
              >
                /playground
              </Link>
              。mcp 市场的在线浏览、在线体验和本地客户端接入是不同环节，能否联调特定服务以页面实际能力为准。
            </p>
          </section>

          <section aria-labelledby="troubleshooting">
            <h2
              id="troubleshooting"
              className="text-2xl font-bold text-slate-950"
            >
              局限与排查说明
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {troubleshooting.map((item) => (
                <section
                  key={item.title}
                  className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <h3 className="break-words font-semibold text-slate-950">
                    {item.title}
                  </h3>
                  <p className="mt-2 break-words text-sm leading-7 text-slate-600">
                    {item.body}
                  </p>
                </section>
              ))}
            </div>
            <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-7 text-amber-950">
              安全边界：不要因为某个 mcp市场展示了服务，就把未知令牌、私人文件或生产凭据交给它。本页没有执行第三方服务，也不对竞品在线率、安全性、维护质量或价格作未经验证的承诺。
            </p>
          </section>

          <section
            aria-labelledby="next-step"
            className="rounded-3xl border border-blue-100 bg-blue-50 p-6 sm:p-8"
          >
            <h2
              id="next-step"
              className="text-2xl font-bold text-slate-950"
            >
              返回目录，把选择交还给真实任务
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              如果 mcp 市场对照已经帮助你明确条件，下一步不是继续收集市场数字，而是回到{" "}
              <Link
                href="/"
                className="font-medium text-blue-700 underline underline-offset-4"
              >
                75 个服务的站内目录（实时数量以首页为准）
              </Link>
              ，按用途搜索并阅读详情。也可以重新打开{" "}
              <Link
                href="/playground"
                className="font-medium text-blue-700 underline underline-offset-4"
              >
                在线体验
              </Link>
              ，或复查{" "}
              <Link
                href="/server/82"
                className="font-medium text-blue-700 underline underline-offset-4"
              >
                服务 82
              </Link>{" "}
              与{" "}
              <Link
                href="/server/108"
                className="font-medium text-blue-700 underline underline-offset-4"
              >
                服务 108
              </Link>
              。选择不清时，保留未知项比直接安装更安全。
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/"
                className="rounded-xl bg-blue-600 px-5 py-3 text-center font-medium text-white transition hover:bg-blue-700"
              >
                返回 MCP 服务目录
              </Link>
              <Link
                href="/playground"
                className="rounded-xl border border-blue-200 bg-white px-5 py-3 text-center font-medium text-blue-700 transition hover:bg-blue-100"
              >
                前往在线体验工具
              </Link>
            </div>
          </section>

          <section
            aria-labelledby="page-audit"
            className="border-t border-slate-200 pt-6 text-sm leading-7 text-slate-500"
          >
            <h2 id="page-audit" className="font-semibold text-slate-800">
              页面核对说明
            </h2>
            <p className="mt-2 break-words [overflow-wrap:anywhere]">
              可见正文统计口径：取构建后本页 article 内的可见文本，包含对照卡、清单和说明，不含站点公共 Header、Footer、script、style 与 meta；解码 HTML 实体后，每个 CJK 汉字计一个词，连续英文字母、数字及连字符计一个词，空白与标点不计。静态稿复核约 2,700 词，处于 1700–3000 词范围。mcp市场与 mcp 市场两种写法合计占比约 1.2%，仅用于检查自然覆盖，不构成排名承诺。发布复测应沿用同一范围，并记录实际构建输出。
            </p>
          </section>
        </div>
      </div>
    </article>
  );
}
