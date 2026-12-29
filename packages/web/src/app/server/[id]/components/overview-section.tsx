import { ServerInfo, ServerTool } from "@/schema";
import { CubeIcon } from "@radix-ui/react-icons";
import * as Separator from "@radix-ui/react-separator";
import { Flame, Tag } from "lucide-react";
import { motion, Variants } from "motion/react";
import { FC } from "react";
import { InstallationGuide } from "./installation-guide";

interface OverviewSectionProps {
  server: ServerInfo;
  tools: ServerTool[];
}

/**
 * 概览部分组件
 */
export const OverviewSection: FC<OverviewSectionProps> = ({
  server,
  tools,
}) => {
  const tags = server.tag?.split(",").filter(Boolean) ?? [];

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.2, bounce: 0 } },
  };

  return (
    <motion.div className="w-full" initial={false} animate="visible">
      <motion.div className="mb-6" variants={itemVariants}>
        <h2 className="flex items-center text-lg font-medium mb-4">
          <CubeIcon className="w-5 h-5 mr-2 text-blue-500" />
          描述
        </h2>
        <p className="text-gray-600 leading-relaxed">{server.description}</p>
        <section className="mt-4 space-y-2 text-sm leading-6 text-gray-700" aria-label="核对服务来源">
          <h2 className="font-medium text-gray-900">接入前先核对来源</h2>
          <p>
            目录中的 {server.display_name} 对应标识 {server.qualified_name}。
            对照发布方说明，确认包名、适用客户端及所需权限。名称相似的条目可能连接不同的数据源。
          </p>
          {server.connectionsUnavailable || !server.connections.length ? (
            <p>这里缺少完整的接入资料。请勿将其他同名服务的配置直接用于此条目，也不要把密钥发给对话助手。</p>
          ) : (
            <p>
              本条目列出 {server.connections.length} 种连接配置。先确认自己的客户端支持对应方式，再用不含个人资料的样例核对返回值。
              显示安装说明不能证明服务已在你的设备上运行。
            </p>
          )}
        </section>
      </motion.div>

      <Separator.Root className="h-px w-full bg-gray-200 my-6" />

      <motion.div variants={itemVariants}>
        {server.connectionsUnavailable || !server.connections.length ? (
          <p role="status" className="text-sm leading-6 text-gray-700">
            暂时无法验证安装配置。
            {server.package_url === "https://www.npmjs.com/package/" + server.qualified_name && (
              <a className="mt-2 block w-fit font-medium text-blue-700 underline" href={server.package_url} target="_blank" rel="noopener noreferrer">
                查看 npm 软件包说明
              </a>
            )}
          </p>
        ) : (
          <InstallationGuide server={server} />
        )}
      </motion.div>

      <Separator.Root className="h-px w-full bg-gray-200 my-6" />

      {tools.length > 0 && (
        <motion.div variants={itemVariants}>
          <h2 className="flex items-center text-lg font-medium mb-4">
            <Flame className="w-5 h-5 mr-2 text-blue-500" />
            热门工具
          </h2>
          <div
            className={`grid gap-4 mt-4 ${tools.length === 1 ? "grid-cols-1" : "md:grid-cols-2 grid-cols-1"}`}
          >
            {tools.slice(0, 4).map((tool) => (
              <motion.div
                key={tool.name}
                className="p-4 bg-gray-50 rounded-md border border-gray-100 transition-all"
              >
                <h3 className="font-semibold text-gray-800 mb-2">
                  {tool.name}
                </h3>
                <p className="text-sm text-gray-600 line-clamp-2">
                  {tool.translation ?? tool.description}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {tags.length > 0 && (
        <>
          <Separator.Root className="h-px w-full bg-gray-200 my-6" />

          <motion.div variants={itemVariants}>
            <h2 className="flex items-center text-lg font-medium mb-4">
              <Tag className="w-5 h-5 mr-2 text-blue-500" />
              标签
            </h2>
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <motion.span
                  key={tag}
                  className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  {tag}
                </motion.span>
              ))}
            </div>
          </motion.div>
        </>
      )}
    </motion.div>
  );
};
