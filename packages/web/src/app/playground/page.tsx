import { Box, Container, Heading, Text } from "@radix-ui/themes";
import Link from "next/link";
import { FC } from "react";

const faqs = [
  {
    question: "什么是 MCP？",
    answer:
      "MCP（Model Context Protocol，模型上下文协议）是一个开放协议标准，用于让 AI 应用（如 Claude Desktop、Cursor）连接外部工具和数据源。配置好 MCP 服务后，AI 就能执行搜索文件、调用 API 等实际操作。",
  },
  {
    question: "需要付费吗？",
    answer:
      "不需要。MCP Hub 中国是免费开源的，本页的快速上手指南也完全免费。你使用的 MCP 服务本身是否收费，取决于该服务的作者，绝大多数常用服务同样免费。",
  },
  {
    question: "支持哪些客户端？",
    answer:
      "凡是支持 MCP 协议的客户端都可以使用，常见的包括 Claude Desktop、Cursor 和 Windsurf。本页以 Claude Desktop 和 Cursor 为例给出配置说明，其他客户端步骤类似。",
  },
  {
    question: "Playground 什么时候上线？",
    answer:
      "互动式在线体验环境（沙盒）仍在开发中，目前还没有确定的上线日期。在此之前，你可以按本页的快速上手指南在本地客户端中体验 MCP 服务，也可以关注 GitHub 仓库获取进展。",
  },
];

const PlaygroundPage: FC = () => {
  return (
    <Box className="min-h-screen bg-gradient-to-b from-gray-50 to-blue-50 py-16">
      <Container size="3">
        <Box className="max-w-3xl mx-auto px-6">
          <Heading
            size="8"
            as="h1"
            className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600 mb-6"
          >
            MCP Playground
          </Heading>

          <Text as="p" size="4" className="text-gray-700 leading-relaxed mb-12">
            MCP（Model Context Protocol）是让 AI 应用连接外部工具和数据的开放协议。本页为你提供免费的中文快速上手指南：从 MCP Hub 中国精选服务、完成 Claude Desktop 或 Cursor 配置，到验证连接是否成功。本站全部内容开源，无需付费。
          </Text>

          <Box className="p-5 mb-12 bg-blue-50/70 border border-blue-100 rounded-xl">
            <Text as="p" size="2" className="text-gray-600 m-0">
              说明：互动式在线体验环境（沙盒）仍在开发中，尚未上线。今天你可以先按下面的指南在自己的客户端里体验 MCP 服务。
            </Text>
          </Box>

          <Heading size="6" as="h2" className="text-gray-800 mb-6">
            MCP 快速上手
          </Heading>

          <Box className="space-y-8 mb-16">
            <Box>
              <Heading size="4" as="h3" className="text-gray-800 mb-3">
                第 1 步：从服务广场挑选一个 MCP 服务
              </Heading>
              <Text as="p" size="3" className="text-gray-600 leading-relaxed">
                打开{" "}
                <Link href="/" className="text-blue-600 hover:underline">
                  MCP Hub 中国首页
                </Link>
                ，浏览经过筛选的 MCP 服务列表。以{" "}
                <Link href="/server/124" className="text-blue-600 hover:underline">
                  服务详情页
                </Link>
                {" "}
                为例，每个服务都提供名称、简介和包地址，先确认你想让 AI 获得什么能力（例如顺序思考、文件操作等），再进入下一步。
              </Text>
            </Box>

            <Box>
              <Heading size="4" as="h3" className="text-gray-800 mb-3">
                第 2 步：安装并配置到客户端
              </Heading>
              <Text as="p" size="3" className="text-gray-600 leading-relaxed mb-4">
                以社区常用的 sequential-thinking 服务为例，使用 npx 运行，无需全局安装。在 Claude Desktop 中，编辑配置文件（macOS：~/Library/Application Support/Claude/claude_desktop_config.json；Windows：%APPDATA%\\Claude\\claude_desktop_config.json），加入以下 mcpServers 配置：
              </Text>
              <Box className="bg-gray-900 text-gray-100 rounded-xl p-5 overflow-x-auto text-sm font-mono leading-relaxed">
                <pre className="m-0 whitespace-pre">{"{\n  \"mcpServers\": {\n    \"sequential-thinking\": {\n      \"command\": \"npx\",\n      \"args\": [\"-y\", \"@modelcontextprotocol/server-sequential-thinking\"]\n    }\n  }\n}"}</pre>
              </Box>
              <Text as="p" size="3" className="text-gray-600 leading-relaxed mt-4">
                在 Cursor 中同样支持 mcpServers 配置：打开 Cursor 设置的 MCP 页面，添加新的 MCP 服务，填入相同的 command 与 args（Cursor 也会把配置写入自己的 mcp.json）。如果你更喜欢图形界面，可以在 MCP Hub 中国的服务详情页使用一键安装（Cursor 支持），会自动完成上述配置。
              </Text>
            </Box>

            <Box>
              <Heading size="4" as="h3" className="text-gray-800 mb-3">
                第 3 步：验证连接
              </Heading>
              <Text as="p" size="3" className="text-gray-600 leading-relaxed">
                保存配置后重启客户端。Claude Desktop 会在输入框附近显示可用的 MCP 工具图标；Cursor 会在 MCP 设置页把该服务标记为已连接（绿色状态）。如果连接失败，先确认 Node.js 已安装（终端运行 node -v 可看到版本号），再检查 JSON 格式是否正确、包名是否与详情页一致。
              </Text>
            </Box>
          </Box>

          <Heading size="6" as="h2" className="text-gray-800 mb-6">
            Playground 将提供什么
          </Heading>
          <Text as="p" size="3" className="text-gray-600 leading-relaxed mb-12">
            开发中的互动式体验环境计划提供：在浏览器中直接运行预置 MCP 示例、可视化查看工具调用过程，以及无需本地部署的沙盒环境。功能就绪后会在本页第一时间更新。
          </Text>

          <Heading size="6" as="h2" className="text-gray-800 mb-6">
            常见问题
          </Heading>
          <Box className="space-y-6 mb-16">
            {faqs.map((faq) => (
              <Box key={faq.question}>
                <Heading size="4" as="h3" className="text-gray-800 mb-2">
                  {faq.question}
                </Heading>
                <Text as="p" size="3" className="text-gray-600 leading-relaxed m-0">
                  {faq.answer}
                </Text>
              </Box>
            ))}
          </Box>

          <Box className="pt-8 border-t border-gray-200">
            <Text as="p" size="3" className="text-gray-600">
              准备好了？回到{" "}
              <Link href="/" className="text-blue-600 hover:underline">
                MCP 服务广场
              </Link>{" "}
              挑选一个服务开始，或先看看{" "}
              <Link href="/server/124" className="text-blue-600 hover:underline">
                这个服务详情页
              </Link>
              。
            </Text>
          </Box>
        </Box>
      </Container>
    </Box>
  );
};

export default PlaygroundPage;
