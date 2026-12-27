"use client";

import { ServerTool } from "@/schema";
import * as Collapsible from "@radix-ui/react-collapsible";
import type { UseQueryResult } from "@tanstack/react-query";
import { motion, Variants } from "motion/react";
import { FC, useEffect, useState } from "react";

export interface ToolsSectionProps {
  toolsQuery: UseQueryResult<ServerTool[]>;
}

/**
 * 工具列表区域组件
 */
export const ToolsSection: FC<ToolsSectionProps> = ({ toolsQuery }) => {
  if (toolsQuery.isSuccess) {
    return <ToolsList tools={toolsQuery.data} />;
  }

  if (toolsQuery.isError && ["incomplete", "missing"].includes(toolsQuery.error.message)) {
    return (
      <p role="status" className="py-8 text-center text-sm leading-6 text-gray-700">
        {toolsQuery.error.message === "missing" ? "暂未收录工具说明。" : "现有工具说明不完整，请查阅服务的官方文档。"}
      </p>
    );
  }
  const loading = toolsQuery.isPending || toolsQuery.isFetching;

  return (
    <div className="flex min-h-24 flex-col items-center justify-center gap-3 rounded-lg bg-gray-50 px-4 py-5 text-center sm:flex-row sm:gap-4">
      <p
        role="status"
        aria-live="polite"
        className="text-sm leading-6 text-gray-700"
      >
        {loading ? "正在加载工具…" : "工具加载失败，请稍后重试。"}
      </p>
      {toolsQuery.isFetched && (
        <button
          type="button"
          aria-disabled={loading}
          onClick={() => {
            if (!loading) {
              void toolsQuery.refetch({ cancelRefetch: false });
            }
          }}
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-md bg-blue-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 aria-disabled:cursor-wait aria-disabled:opacity-60"
        >
          {loading ? "重试中…" : "重试"}
        </button>
      )}
    </div>
  );
};

const ToolsList: FC<{ tools: ServerTool[] }> = ({ tools }) => {
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>(
    {},
  );

  // 初始化默认展开所有项目
  useEffect(() => {
    const initialExpandedState: Record<string, boolean> = {};
    tools.forEach((tool) => {
      initialExpandedState[tool.name] = true;
    });
    setExpandedItems(initialExpandedState);
  }, [tools]);

  const containerVariants: Variants = {
    visible: {
      transition: {
        staggerChildren: 0,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.2, bounce: 0 } },
  };

  const toggleExpand = (toolName: string) => {
    setExpandedItems((prev) => ({
      ...prev,
      [toolName]: !prev[toolName],
    }));
  };

  if (tools.length === 0) {
    return (
      <motion.div
        role="status"
        className="flex min-h-24 items-center justify-center rounded-lg bg-gray-50 px-4 py-5 text-center text-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <p className="text-gray-500">该服务器没有可用的工具</p>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="flex flex-col gap-3 my-3"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      {tools.map((tool) => (
        <motion.div
          key={tool.name}
          className="flex flex-row justify-between items-start p-4 bg-white border border-gray-100 rounded-lg hover:border-blue-200 cursor-pointer"
          variants={itemVariants}
          whileHover={{ transition: { duration: 0 } }}
        >
          <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
            <div className="mb-1 flex items-center justify-between gap-3">
              <h3 className="m-0 min-w-0 font-mono font-medium text-black">
                {tool.name}
              </h3>

              <button
                type="button"
                aria-expanded={Boolean(expandedItems[tool.name])}
                aria-label={`${expandedItems[tool.name] ? "收起" : "展开"} ${tool.name}`}
                className="flex min-h-9 shrink-0 items-center whitespace-nowrap rounded text-xs text-blue-600 transition-colors hover:text-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleExpand(tool.name);
                }}
              >
                {expandedItems[tool.name] ? (
                  <div className="flex items-center">
                    <svg
                      className="w-4 h-4 mr-1"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M18 15l-6-6-6 6"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    收起
                  </div>
                ) : (
                  <div className="flex items-center">
                    <svg
                      className="w-4 h-4 mr-1"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M6 9l6 6 6-6"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    展开
                  </div>
                )}
              </button>
            </div>

            <Collapsible.Root open={expandedItems[tool.name] || false}>
              <Collapsible.Content
                className={
                  expandedItems[tool.name]
                    ? "text-gray-600 text-sm"
                    : "text-gray-600 text-sm line-clamp-2"
                }
              >
                {/* 优先显示中文翻译，如果没有则显示原文 */}
                {tool.translation || tool.description}
              </Collapsible.Content>
            </Collapsible.Root>
          </div>
        </motion.div>
      ))}
    </motion.div>
  );
};
