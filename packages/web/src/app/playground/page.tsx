import {
  CodeIcon,
  LightningBoltIcon,
  RocketIcon,
  StarIcon,
} from "@radix-ui/react-icons";
import { Box, Container, Flex, Heading, Text } from "@radix-ui/themes";
import Link from "next/link";

const features = [
  {
    title: "互动式体验",
    description: "计划通过可视化界面直观体验 MCP 服务提供的工具与资源。",
    icon: <RocketIcon width={24} height={24} />,
  },
  {
    title: "实时示例",
    description: "计划展示清晰的调用示例，帮助你理解请求与返回结果。",
    icon: <StarIcon width={24} height={24} />,
  },
  {
    title: "沙盒测试",
    description: "计划在隔离的测试环境中试用服务，减少本地配置的试错成本。",
    icon: <LightningBoltIcon width={24} height={24} />,
  },
  {
    title: "配置参考",
    description: "计划整理与目录服务配套的接入说明和排查提示。",
    icon: <CodeIcon width={24} height={24} />,
  },
];

const configSnippet = `{
  "mcpServers": {
    "example-server": {
      "command": "npx",
      "args": ["-y", "你选择的-mcp-服务包名"]
    }
  }
}`;

const faqs = [
  {
    question: "什么是 MCP？",
    answer:
      "MCP（Model Context Protocol，模型上下文协议）是一套开放协议，用统一方式让 AI 应用连接外部工具、数据源和服务。",
  },
  {
    question: "需要付费吗？",
    answer:
      "MCP Hub 中国平台本身免费、开源。具体 MCP 服务是否收费取决于其提供方，接入前请查看对应服务的说明与条款。",
  },
  {
    question: "支持哪些客户端？",
    answer:
      "支持 MCP 的客户端都可以接入相应服务，常见的包括 Claude Desktop、Cursor 等。不同客户端的配置文件位置和字段细节可能不同，请以客户端文档为准。",
  },
  {
    question: "Playground 什么时候上线？",
    answer:
      "交互式沙盒仍在开发中，目前没有可承诺的上线日期。页面会如实更新进展；在等待期间，你可以按照本页教程在本地客户端体验 MCP。",
  },
];

const PlaygroundPage = () => {
  return (
    <Box className="min-h-screen bg-gradient-to-b from-gray-50 to-blue-50 py-16 md:py-20">
      <Container size="3" className="px-4">
        <div className="mx-auto max-w-4xl space-y-12">
          <section className="text-center">
            <Heading
              size="8"
              className="mb-6 bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent"
            >
              MCP Playground
            </Heading>
            <Text as="p" size="4" className="mx-auto max-w-3xl leading-8 text-gray-700">
              MCP（模型上下文协议）是让 AI 应用连接外部工具与数据源的开放协议。本页今天为你提供免费、开源的 MCP 服务目录入口，以及可在 Claude Desktop 和 Cursor 中实际使用的安装配置教程；在线交互沙盒仍在开发中，暂不能在此页面直接运行服务。
            </Text>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-sm">
              <Link href="/" className="font-medium text-blue-600 hover:text-blue-800 hover:underline">
                前往 MCP 服务目录
              </Link>
              <Link href="/server/124" className="font-medium text-blue-600 hover:text-blue-800 hover:underline">
                查看服务详情页示例
              </Link>
            </div>
          </section>

          <Box className="rounded-xl border border-amber-200 bg-amber-50 p-6">
            <Heading size="4" as="h2" className="mb-2 text-amber-950">
              当前状态说明
            </Heading>
            <Text as="p" size="3" className="leading-7 text-amber-900">
              诚实地说明：交互式沙盒仍在开发中，本页目前不提供在线运行环境。以下本地客户端配置方法现在就可以使用。
            </Text>
          </Box>

          <section className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm md:p-10">
            <Heading size="6" as="h2" className="mb-6 text-gray-900">
              MCP 中文快速上手
            </Heading>
            <ol className="space-y-8 text-gray-700">
              <li className="leading-8">
                <strong className="text-gray-900">第一步：从目录挑选服务。</strong>
                打开 <Link href="/" className="text-blue-600 hover:underline">MCP Hub 首页目录</Link>，按用途搜索并进入服务详情页。先阅读该服务的运行要求、参数、API 密钥和环境变量说明，也可以参考这个 <Link href="/server/124" className="text-blue-600 hover:underline">服务详情页</Link> 查看信息结构。不要直接照抄示例包名：请用详情页给出的真实 npm 包名或启动命令替换。
              </li>
              <li className="leading-8">
                <strong className="text-gray-900">第二步：在 Claude Desktop 或 Cursor 中添加配置。</strong>
                Claude Desktop 可通过设置中的开发者选项打开配置文件（通常为 claude_desktop_config.json）；Cursor 可在设置的 MCP 相关选项中打开 mcp.json。两者都使用下面的 mcpServers 结构，将示例服务名、包名、参数和环境变量替换为详情页要求的内容。如果文件已有其他服务，只把新的服务项合并到 mcpServers 内，不要覆盖原有配置。
                <pre className="mt-4 overflow-x-auto rounded-lg bg-slate-900 p-5 text-sm leading-6 text-slate-100"><code>{configSnippet}</code></pre>
                <p className="mt-4">
                  如果服务需要密钥，请按该服务的说明加入 env 字段，并妥善保管密钥，不要提交到公开仓库。命令基于 npx 时，本机需要先安装 Node.js；若详情页使用 uvx、python 或其他命令，则安装对应的运行环境并替换 command 与 args。
                </p>
              </li>
              <li className="leading-8">
                <strong className="text-gray-900">第三步：重启客户端并验证连接。</strong>
                保存配置后完全退出并重新打开 Claude Desktop 或 Cursor。在 MCP 工具列表或连接状态面板中确认刚添加的服务已出现且状态正常；然后向 AI 提出一个明确使用该服务工具的请求，观察是否触发工具调用并返回合理结果。如果失败，先检查 JSON 格式、Node.js 等运行环境、命令路径、参数和密钥，再查看客户端的 MCP 日志获取具体报错。
              </li>
            </ol>
          </section>

          <section>
            <Heading size="6" as="h2" className="mb-3 text-gray-900">
              Playground 未来会提供什么
            </Heading>
            <Text as="p" size="3" className="mb-6 leading-7 text-gray-600">
              我们的目标是让访问者在连接本地客户端之前，先在浏览器里理解一个 MCP 服务如何工作。以下是规划方向，并非当前已开放的功能：
            </Text>
            <Flex wrap="wrap" gap="4" className="!items-stretch">
              {features.map((feature) => (
                <div key={feature.title} className="min-w-[240px] flex-1">
                  <Box className="h-full rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
                    <Flex direction="column" gap="3">
                      <Box className="w-fit rounded-full bg-blue-100 p-3 text-blue-600">{feature.icon}</Box>
                      <Heading size="4" as="h3">{feature.title}</Heading>
                      <Text as="p" size="2" className="leading-6 text-gray-500">{feature.description}</Text>
                    </Flex>
                  </Box>
                </div>
              ))}
            </Flex>
          </section>

          <section className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm md:p-10">
            <Heading size="6" as="h2" className="mb-6 text-gray-900">常见问题</Heading>
            <div className="space-y-6">
              {faqs.map((faq) => (
                <div key={faq.question}>
                  <Heading size="4" as="h3" className="mb-2 text-gray-900">{faq.question}</Heading>
                  <Text as="p" size="3" className="leading-7 text-gray-600">{faq.answer}</Text>
                </div>
              ))}
            </div>
          </section>
        </div>
      </Container>
    </Box>
  );
};

export default PlaygroundPage;
