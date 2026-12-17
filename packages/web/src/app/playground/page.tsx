"use client";

import {
  CodeIcon,
  LightningBoltIcon,
  RocketIcon,
  StarIcon,
} from "@radix-ui/react-icons";
import { Box, Container, Flex, Heading, Text } from "@radix-ui/themes";
import { motion, type Variants } from "motion/react";
import Head from "next/head";
import Link from "next/link";
import { FC, type ReactNode } from "react";

const WalkthroughStep = ({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: ReactNode;
}) => (
  <section className="min-w-0 py-6 sm:py-8">
    <div className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700"
      >
        {number}
      </span>
      <h2 className="min-w-0 text-lg font-semibold leading-8 text-gray-900 sm:text-xl">
        {title}
      </h2>
    </div>
    <div className="mt-3 min-w-0 space-y-3 sm:pl-11">{children}</div>
  </section>
);

const LocalWalkthrough = () => (
  <article
    aria-label="本地文件读取演练"
    className="mx-auto mt-8 w-full min-w-0 max-w-3xl divide-y divide-gray-100 rounded-2xl border border-blue-100 bg-white px-4 text-left text-base leading-7 text-gray-700 shadow-sm [overflow-wrap:anywhere] sm:px-8"
  >
    <WalkthroughStep number="01" title="在线体验尚未开放：现在可在本地验证什么">
      <p>
        在 Playground 开放前，您可以先验证一次真实的读取过程：让本地 MCP 客户端通过文件系统服务读取一个测试文件，再核对返回的文字。
      </p>
      <p className="rounded-lg bg-blue-50 px-4 py-3 text-blue-900">
        所有示例均由您在本机运行。本站只展示操作说明，不读取、写入或上传您的文件，也不需要您提交文件路径。
      </p>
    </WalkthroughStep>

    <WalkthroughStep number="02" title="准备一个只含测试文件的空目录">
      <p>
        在本机新建独立的空目录，例如 <code>/tmp/mcp-playground</code>。如果目录已经存在，请换一个新名称，不要清空或复用原目录。
      </p>
      <p>
        用本地纯文本编辑器在其中创建唯一的测试文件 <code>hello.txt</code>，以 UTF-8（无 BOM）保存以下一行文字，不加引号或末尾换行：
      </p>
      <pre className="max-w-full whitespace-pre-wrap break-all rounded-lg bg-slate-900 p-4 text-sm leading-6 text-slate-100"><code>Hello, MCP Playground!</code></pre>
      <p>
        确认目录里只有这个文件，不放入个人文件、项目资料或符号链接。记下测试文件的完整路径，后面的示例需要用到它。
      </p>
    </WalkthroughStep>

    <WalkthroughStep number="03" title="连接文件系统服务并读取文件">
      <p>
        本例使用仓库中的 <code>@mcp-hub/server-file-operations</code>。它按运行进程的权限访问文件，支持写入，且没有内置的目录白名单。仅新建测试目录并不能限制服务的访问范围。
      </p>
      <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-amber-950">
        请在受信任的本地隔离环境中运行服务，只将测试目录作为只读数据挂载，不授权整个个人目录。若无法隔离，请先不要连接服务。
      </p>
      <ol className="list-decimal space-y-3 pl-5 marker:text-blue-700">
        <li>
          在已安装依赖的本地仓库中，进入 <code>packages/servers/file-operations</code>，使用 Node.js 18 或更高版本，运行 <code>pnpm build</code> 构建服务。服务代码和构建产物应放在测试目录之外。
        </li>
        <li>
          在支持手动调用工具的本地 MCP 客户端中新建标准输入输出（<code>stdio</code>）连接。启动命令填 <code>node</code>，启动参数只填构建产物 <code>dist/index.js</code> 在隔离环境中的绝对路径，例如 <code>/work/mcp-cn/packages/servers/file-operations/dist/index.js</code>。请替换为实际路径。
        </li>
        <li>
          连接后，在工具列表中选择 <code>read_file</code>。它只需要一个字符串参数 <code>path</code>。将下面的路径替换为服务可见的测试文件绝对路径，再手动执行这一次读取。
        </li>
      </ol>
      <pre className="max-w-full whitespace-pre-wrap break-all rounded-lg bg-slate-900 p-4 text-sm leading-6 text-slate-100"><code>{'{ "path": "/tmp/mcp-playground/hello.txt" }'}</code></pre>
      <p>
        本次只调用 <code>read_file</code>，不调用 <code>write_file</code>，也不需要列出其他目录。请勿开启自动批准工具调用。
      </p>
    </WalkthroughStep>

    <WalkthroughStep number="04" title="核对返回文本，排查路径或权限错误">
      <p>
        读取成功时，工具结果中的 <code>content[0].text</code> 应与测试文件内容完全一致。预期返回文本为：
      </p>
      <pre className="max-w-full whitespace-pre-wrap break-all rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-900"><code>Hello, MCP Playground!</code></pre>
      <dl className="space-y-4">
        <div>
          <dt className="font-semibold text-gray-900">文件路径错误（ENOENT）</dt>
          <dd className="mt-1">
            检查目录名、文件名大小写和扩展名，确认没有误存为 <code>hello.txt.txt</code>。如果使用了隔离挂载，<code>path</code> 应填写服务内部可见的路径，而不是挂载前的路径。
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-gray-900">读取权限错误（EACCES 或 EPERM）</dt>
          <dd className="mt-1">
            确认服务账户能够进入测试目录并读取这个文件，检查只读挂载是否正确。若仍被拒绝，请停止调用，在已有读取权限的隔离位置重新准备测试文件。不要以管理员身份运行，也不要放宽其他目录的权限。
          </dd>
        </div>
      </dl>
      <p>若文字不同，请检查文件编码、空格和末尾换行。核对完成后，断开本地服务连接。</p>
    </WalkthroughStep>

    <WalkthroughStep number="05" title="回到服务目录查找文件操作服务">
      <p>
        返回本站首页的服务目录，按「文件操作」查看同类服务。下方入口会预选这个分类；您也可以在目录中切换分类，或点击「清除筛选」恢复全部服务。
      </p>
      <Link
        href="/?category=文件操作#servers"
        prefetch={false}
        className="inline-flex min-h-11 max-w-full items-center justify-center rounded-lg bg-blue-600 px-5 py-3 text-center font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-offset-4"
      >
        返回首页服务目录，查看「文件操作」
        <span aria-hidden="true" className="ml-2">→</span>
      </Link>
    </WalkthroughStep>
  </article>
);

const PlaygroundPage: FC = () => {
  // 定义动画变体
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        type: "spring",
        stiffness: 100,
        damping: 15,
      },
    },
  };

  const iconContainerVariants: Variants = {
    hidden: { scale: 0.8, opacity: 0 },
    visible: {
      scale: 1,
      opacity: 1,
      transition: {
        type: "spring",
        stiffness: 150,
        damping: 15,
        delay: 0.3,
      },
    },
  };

  const features = [
    {
      title: "互动式体验",
      description: "通过可视化界面直观体验 MCP 的强大功能",
      icon: <RocketIcon width={24} height={24} />,
    },
    {
      title: "实时示例",
      description: "查看和测试预置的示例，了解最佳实践",
      icon: <StarIcon width={24} height={24} />,
    },
    {
      title: "高效开发",
      description: "在沙盒环境中测试您的代码，无需本地部署",
      icon: <LightningBoltIcon width={24} height={24} />,
    },
    {
      title: "学习资源",
      description: "获取丰富的教程和参考资料，加速您的开发旅程",
      icon: <CodeIcon width={24} height={24} />,
    },
  ];

  return (
    <Box className="min-h-screen bg-gradient-to-b from-gray-50 to-blue-50 px-4 py-12 sm:py-16">
      <Head>
        <title>MCP Hub Playground</title>
        <meta
          name="description"
          content="MCP 在线体验环境，提供互动式界面和实时示例，帮助您快速上手模型上下文协议"
        />
      </Head>
      <Container size="3">
        <motion.div
          className="text-center"
          initial="hidden"
          animate="visible"
          variants={containerVariants}
        >
          <motion.div variants={itemVariants}>
            <Heading
              as="h1"
              size="8"
              className="mt-8 bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600 mb-4 [overflow-wrap:anywhere]"
            >
              MCP Playground
            </Heading>
          </motion.div>
          <motion.div variants={itemVariants}>
            <Text
              size="5"
              as="p"
              className="text-gray-600 max-w-2xl mx-auto mb-8"
            >
              我们的交互式体验环境即将上线，为您带来直观、高效的 MCP 开发体验
            </Text>
          </motion.div>
        </motion.div>
        <LocalWalkthrough />
        <motion.div
          className="mt-12 text-center"
          initial="hidden"
          animate="visible"
          variants={containerVariants}
        >
          <motion.div variants={iconContainerVariants} className="py-6">
            <div className="relative w-24 h-24 mx-auto mb-2">
              <motion.div
                className="absolute inset-0 bg-blue-500 rounded-full opacity-20"
                animate={{
                  scale: [1, 1.2, 1],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <svg
                  className="w-16 h-16 text-blue-600"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    fillRule="evenodd"
                    d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            </div>
          </motion.div>
          <Heading as="h2" size="6" className="text-gray-900">
            即将上线的 Playground 功能
          </Heading>
          <Flex
            className="gap-6 mt-6 !justify-center"
            wrap="wrap"
          >
            {features.map((feature, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                className="w-full min-w-0 max-w-[350px] sm:basis-[45%]"
                custom={index}
              >
                <Box className="p-6 bg-white rounded-xl shadow-sm border border-gray-100 transition-all duration-300 hover:shadow-md hover:border-blue-100">
                  <Flex direction="column" align="center" gap="3">
                    <Box className="p-3 bg-blue-100 rounded-full text-blue-600 mb-2">
                      {feature.icon}
                    </Box>
                    <Heading size="4" as="h3">
                      {feature.title}
                    </Heading>
                    <Text as="p" size="2" className="text-gray-500 text-center">
                      {feature.description}
                    </Text>
                  </Flex>
                </Box>
              </motion.div>
            ))}
          </Flex>
          {/* <motion.div variants={itemVariants} className="mt-16">
            <Flex justify="center" gap="4" direction={{ initial: 'column', sm: 'row' }}>
              <Button size="3" variant="solid">
                预约体验
              </Button>
              <Button size="3" variant="outline">
                查看文档
              </Button>
            </Flex>
          </motion.div>

          <motion.div variants={itemVariants} className="mt-12">
            <Text size="2" className="text-gray-400">
              预计上线时间：2025 Q2
            </Text>
          </motion.div> */}
        </motion.div>
      </Container>
    </Box>
  );
};

export default PlaygroundPage;
