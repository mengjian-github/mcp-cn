"use client";

import {
  CodeIcon,
  LightningBoltIcon,
  RocketIcon,
  StarIcon,
} from "@radix-ui/react-icons";
import { Box, Container, Flex, Heading, Text } from "@radix-ui/themes";
import { motion } from "motion/react";
import Head from "next/head";
import Link from "next/link";
import { FC } from "react";
const styles = {
  localGuide: "mx-auto mt-16 w-full min-w-0 max-w-[960px] text-left max-sm:mt-12",
  steps: "m-0 grid list-none gap-6 p-0 max-sm:gap-4",
  step: "min-w-0 scroll-mt-24 rounded-xl border border-slate-200 bg-white/90 p-8 shadow-[0_8px_24px_rgba(15,23,42,0.05)] max-sm:px-4 max-sm:py-5",
  stepTitle:
    "m-0 mb-4 flex items-start gap-3 break-words text-xl font-bold leading-normal text-slate-800 [overflow-wrap:anywhere] max-sm:gap-2.5 max-sm:text-lg",
  stepNumber:
    "mt-px inline-flex h-8 w-8 flex-[0_0_32px] items-center justify-center rounded-full bg-blue-100 text-sm text-blue-700 max-sm:h-7 max-sm:w-7 max-sm:flex-[0_0_28px]",
  paragraph:
    "m-0 mb-4 break-words text-base leading-[1.85] text-slate-600 [overflow-wrap:anywhere]",
  detailList:
    "m-0 mb-4 pl-[1.4rem] leading-[1.85] text-slate-600 [&_li]:mb-2 [&_li]:pl-1 [&_li]:[overflow-wrap:anywhere]",
  subheading: "mx-0 mb-2 mt-6 text-base font-bold leading-relaxed text-slate-700",
  inlineCode:
    "break-words rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[0.9em] text-blue-800 [overflow-wrap:anywhere]",
  codeBlock:
    "m-0 mb-4 max-w-full overflow-x-auto whitespace-pre rounded-lg border border-slate-800 bg-slate-900 p-4 font-mono text-sm leading-[1.75] text-slate-200 [overflow-wrap:normal] [tab-size:2] [-webkit-overflow-scrolling:touch] max-sm:p-3.5 max-sm:text-xs",
  sampleText:
    "m-0 mb-4 break-words rounded-lg border border-dashed border-blue-300 bg-blue-50 px-4 py-3 font-mono leading-[1.75] text-blue-900 [overflow-wrap:anywhere]",
  note: "m-0 mb-4 break-words rounded-r-lg border-l-[3px] border-l-blue-400 bg-slate-50 px-4 py-3 text-sm leading-[1.8] text-slate-600 [overflow-wrap:anywhere]",
  homeLink:
    "m-0 mb-4 inline-flex min-h-11 items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-center font-semibold leading-normal text-white no-underline transition-colors duration-300 hover:bg-blue-700 hover:text-white focus-visible:bg-blue-700 focus-visible:text-white max-sm:w-full",
};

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

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        type: "spring" as const,
        stiffness: 100,
        damping: 15,
      },
    },
  };

  const iconContainerVariants = {
    hidden: { scale: 0.8, opacity: 0 },
    visible: {
      scale: 1,
      opacity: 1,
      transition: {
        type: "spring" as const,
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
    <Box className="min-h-screen bg-gradient-to-b from-gray-50 to-blue-50 py-20">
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
              size="8"
              className="mt-8 bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600 mb-4"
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
          <motion.div variants={iconContainerVariants} className="py-8">
            <div className="relative w-32 h-32 mx-auto mb-2">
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
          <Flex
            className="flex-col md:flex-row gap-6 mt-6 !justify-center"
            wrap="wrap"
          >
            {features.map((feature, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                className="flex-1 min-w-[280px] max-w-[350px]"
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

        <section
          className={styles.localGuide}
          aria-label="MCP Playground 本地文件读取验证"
        >
          <ol className={styles.steps}>
            <li>
              <article
                className={styles.step}
                aria-labelledby="local-verification-scope"
              >
                <h2
                  id="local-verification-scope"
                  className={styles.stepTitle}
                >
                  <span className={styles.stepNumber} aria-hidden="true">
                    01
                  </span>
                  在线体验尚未开放：现在可在本地验证什么
                </h2>
                <p className={styles.paragraph}>
                  这份 MCP Playground
                  示例只在您自己的设备和本地 MCP 客户端中运行。本站当前不提供在线执行、远程工具调用或文件上传，也不会接收您创建的测试文件。
                </p>
                <p className={styles.paragraph}>
                  您可以借此验证本地客户端能否连接文件系统服务、发现{" "}
                  <code className={styles.inlineCode}>read_file</code>{" "}
                  工具、传入文件路径并核对返回文本；整个过程中，文件始终留在您的设备上。
                </p>
              </article>
            </li>

            <li>
              <article
                className={styles.step}
                aria-labelledby="isolated-test-directory"
              >
                <h2
                  id="isolated-test-directory"
                  className={styles.stepTitle}
                >
                  <span className={styles.stepNumber} aria-hidden="true">
                    02
                  </span>
                  准备一个只含测试文件的空目录
                </h2>
                <ol className={styles.detailList}>
                  <li>
                    在您有权管理的本地工作区新建空目录{" "}
                    <code className={styles.inlineCode}>
                      mcp-playground-local-test
                    </code>
                    ，不要直接把主目录、磁盘根目录或已有的个人文件目录当作测试目录。
                  </li>
                  <li>
                    确认目录新建时为空，只在其中创建{" "}
                    <code className={styles.inlineCode}>
                      mcp-playground-test.txt
                    </code>
                    ，不要放入真实个人文件或其他资料。
                  </li>
                  <li>
                    用文本编辑器写入下面这一行固定文本，保存后关闭文件；为便于精确比较，请不要额外添加空行：
                  </li>
                </ol>
                <p className={styles.sampleText}>
                  MCP Playground 本地文件读取验证成功。
                </p>
                <pre className={styles.codeBlock}>
                  <code>{`mcp-playground-local-test/
└── mcp-playground-test.txt`}</code>
                </pre>
                <p className={styles.paragraph}>
                  最后记录这个测试文件的完整绝对路径，下一步的{" "}
                  <code className={styles.inlineCode}>path</code>{" "}
                  只指向它。目录结构应保持与上方一致。
                </p>
              </article>
            </li>

            <li>
              <article
                className={styles.step}
                aria-labelledby="connect-and-read"
              >
                <h2 id="connect-and-read" className={styles.stepTitle}>
                  <span className={styles.stepNumber} aria-hidden="true">
                    03
                  </span>
                  连接文件系统服务并读取文件
                </h2>
                <p className={styles.paragraph}>
                  在本地 MCP 客户端的 MCP 配置中加入以下服务，保存后按该客户端的方式重载并连接{" "}
                  <code className={styles.inlineCode}>file-operations</code>
                  。配置与服务 README 一致，通过 npx 启动{" "}
                  <code className={styles.inlineCode}>
                    @mcp-hub/server-file-operations
                  </code>
                  ；该包要求 Node.js 18 或更高版本。
                </p>
                <pre className={styles.codeBlock}>
                  <code>{`{
  "mcpServers": {
    "file-operations": {
      "command": "npx",
      "args": ["@mcp-hub/server-file-operations"]
    }
  }
}`}</code>
                </pre>
                <p className={styles.note}>
                  本次操作范围限定为第二节的独立测试目录：连接后只对其中的测试文件发起下述调用，不填写主目录、磁盘根目录或个人文件路径。当前服务实现没有目录白名单、allowedRoots
                  等配置参数，也没有只读模式，请勿添加这些未支持的参数。这里的隔离来自独立测试目录和固定{" "}
                  <code className={styles.inlineCode}>path</code>
                  ，并不是服务强制的安全沙箱；服务仍提供写文件工具，本示例不会调用它。
                </p>
                <h3 className={styles.subheading}>只读调用示例</h3>
                <p className={styles.paragraph}>
                  让已连接的本地客户端调用{" "}
                  <code className={styles.inlineCode}>read_file</code>
                  。该工具只需要字符串参数{" "}
                  <code className={styles.inlineCode}>path</code>
                  ；请先将示例路径替换为您刚记录的测试文件完整绝对路径：
                </p>
                <pre className={styles.codeBlock}>
                  <code>{`{
  "name": "read_file",
  "arguments": {
    "path": "/你的绝对路径/mcp-playground-local-test/mcp-playground-test.txt"
  }
}`}</code>
                </pre>
              </article>
            </li>

            <li>
              <article
                className={styles.step}
                aria-labelledby="verify-and-troubleshoot"
              >
                <h2
                  id="verify-and-troubleshoot"
                  className={styles.stepTitle}
                >
                  <span className={styles.stepNumber} aria-hidden="true">
                    04
                  </span>
                  核对返回文本，排查路径或权限错误
                </h2>
                <p className={styles.paragraph}>
                  成功时，服务返回的{" "}
                  <code className={styles.inlineCode}>content[0].text</code>{" "}
                  应与第二节完全一致。客户端可能用不同界面展示结果，但核心响应如下：
                </p>
                <pre className={styles.codeBlock}>
                  <code>{`{
  "content": [
    {
      "type": "text",
      "text": "MCP Playground 本地文件读取验证成功。"
    }
  ]
}`}</code>
                </pre>
                <p className={styles.paragraph}>
                  逐字比较中文、空格和句末标点；如果编辑器自动添加了换行，请先统一测试文件内容再比较，不要改用其他文件代替。
                </p>
                <h3 className={styles.subheading}>路径或文件名错误</h3>
                <p className={styles.paragraph}>
                  如果错误包含{" "}
                  <code className={styles.inlineCode}>ENOENT</code> 或{" "}
                  <code className={styles.inlineCode}>no such file</code>
                  ，请在系统文件管理器中重新打开第二节的测试目录，确认目录名、{" "}
                  <code className={styles.inlineCode}>
                    mcp-playground-test.txt
                  </code>{" "}
                  的拼写及{" "}
                  <code className={styles.inlineCode}>.txt</code>{" "}
                  后缀，再复制该文件的完整绝对路径更新{" "}
                  <code className={styles.inlineCode}>path</code>
                  。检查是否误写成其他目录、漏掉一层目录或保存成{" "}
                  <code className={styles.inlineCode}>.txt.txt</code>
                  ，修正后仅重试同一个测试文件。
                </p>
                <h3 className={styles.subheading}>读取权限错误</h3>
                <p className={styles.paragraph}>
                  如果错误包含{" "}
                  <code className={styles.inlineCode}>EACCES</code> 或{" "}
                  <code className={styles.inlineCode}>permission denied</code>
                  ，请确认运行本地客户端和服务的系统用户对该测试文件有读取权限。macOS
                  或 Linux 可在测试目录内执行{" "}
                  <code className={styles.inlineCode}>
                    chmod u+r mcp-playground-test.txt
                  </code>
                  ；Windows 可在该文件的“属性”中检查当前用户的读取权限。随后重载本地服务连接并用同一路径重试。只调整这个测试文件，不使用{" "}
                  <code className={styles.inlineCode}>sudo</code>
                  或递归修改权限，也不要为了排错开放主目录或整个磁盘。
                </p>
              </article>
            </li>

            <li>
              <article
                className={styles.step}
                aria-labelledby="find-file-services"
              >
                <h2 id="find-file-services" className={styles.stepTitle}>
                  <span className={styles.stepNumber} aria-hidden="true">
                    05
                  </span>
                  回到服务目录查找文件操作服务
                </h2>
                <p className={styles.paragraph}>
                  完成本地核对后，可以从本示例直接回到本站首页，继续使用现有服务目录：
                </p>
                <Link href="/" className={styles.homeLink}>
                  返回本站首页，查找「文件操作」服务
                </Link>
                <p className={styles.paragraph}>
                  在首页首屏的服务搜索框输入「文件操作」，或点击“热门搜索”中的「文件操作」。现有目录会按服务包名、显示名称和描述展示匹配结果，您可以打开结果卡片继续查看同类服务。此入口不携带额外筛选参数，也无需把本地测试文件带回本站。
                </p>
              </article>
            </li>
          </ol>
        </section>
      </Container>
    </Box>
  );
};

export default PlaygroundPage;
