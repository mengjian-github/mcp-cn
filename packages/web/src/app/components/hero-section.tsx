"use client";

import { MagnifyingGlassIcon } from "@radix-ui/react-icons";
import { Heading, Text } from "@radix-ui/themes";
import { motion } from "motion/react";
import { FC, useEffect, useRef, useState } from "react";
import { AnimatedCounter } from "./animated-counter";
import { Sparkles, Zap, Users, Globe } from "lucide-react";

interface StatItem {
  value: number;
  label: string;
  icon?: React.ReactNode;
}

interface HeroSectionProps {
  title: string;
  description: string;
  stats: StatItem[];
  searchTerm: string;
  matchCount: number;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
}

export const HeroSection: FC<HeroSectionProps> = ({
  title,
  description,
  stats,
  searchTerm,
  matchCount,
  onSearchChange,
  onSearchSubmit,
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const searchInput = useRef<HTMLInputElement>(null);
  const isComposing = useRef(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  // 增强统计数据显示
  const enhancedStats = [
    { ...stats[0], icon: <Zap className="w-5 h-5" />, color: "from-blue-500 to-cyan-500" },
    { ...stats[1], icon: <Sparkles className="w-5 h-5" />, color: "from-purple-500 to-pink-500" },
    { ...stats[2], icon: <Users className="w-5 h-5" />, color: "from-green-500 to-emerald-500" },
    { ...stats[3], icon: <Globe className="w-5 h-5" />, color: "from-orange-500 to-red-500" },
  ];

  return (
    <header className="relative" role="banner">
      {/* 增强背景效果 */}
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        {/* 动态渐变背景 */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50/30 via-white/50 to-indigo-50/30"></div>
        
        {/* 浮动装饰元素 */}
        <motion.div
          className="absolute top-1/4 left-1/4 w-64 h-64 bg-gradient-to-r from-blue-400/10 to-cyan-400/10 rounded-full blur-3xl"
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.6, 0.3],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
        
        <motion.div
          className="absolute top-1/3 right-1/4 w-48 h-48 bg-gradient-to-l from-purple-400/10 to-pink-400/10 rounded-full blur-3xl"
          animate={{
            scale: [1.2, 1, 1.2],
            opacity: [0.4, 0.7, 0.4],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 2,
          }}
        />

        {/* 网格背景 */}
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGZpbGw9IiNGMEY0RjgiIGQ9Ik0wIDBoNjB2NjBIMHoiLz48cGF0aCBkPSJNNjAgMzBjMCAxNi41NjktMTMuNDMxIDMwLTMwIDMwQzEzLjQzMSA2MCAwIDQ2LjU2OSAwIDMwIDAgMTMuNDMxIDEzLjQzMSAwIDMwIDBjMTYuNTY5IDAgMzAgMTMuNDMxIDMwIDMweiIgc3Ryb2tlPSIjRTZFQkYxIiBzdHJva2Utd2lkdGg9Ii41Ii8+PC9nPjwvc3ZnPg==')] opacity-[0.02]" />
      </div>

      <div className="relative z-[1] mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-9 lg:py-10">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="min-w-0 text-left lg:col-span-7">
            <h1 className="text-3xl font-bold leading-tight tracking-tight [overflow-wrap:anywhere] [text-wrap:balance] sm:text-5xl xl:text-6xl">
              <span className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-600 bg-clip-text text-transparent">
                {title}
              </span>
            </h1>
              
            <form
              role="search"
              aria-label="MCP 服务搜索"
              className="mt-4 flex w-full min-w-0 items-center gap-2 rounded-2xl border border-blue-200 bg-white p-1.5 pl-4 shadow-lg shadow-blue-900/5 transition-colors focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-500/30 sm:mt-6 sm:pl-5"
              onSubmit={(event) => {
                event.preventDefault();
                if (isComposing.current || !searchTerm.trim()) return;
                searchInput.current?.blur();
                onSearchSubmit();
              }}
            >
              <input
                ref={searchInput}
                type="search"
                name="search"
                autoComplete="off"
                enterKeyHint="search"
                aria-label="搜索 MCP 服务，按名称、包名或简介查找"
                className="min-h-11 min-w-0 flex-1 bg-transparent text-base text-gray-900 placeholder:text-gray-500 focus:outline-none sm:text-lg"
                placeholder="搜索 MCP 服务"
                value={searchTerm}
                onChange={(event) => onSearchChange(event.target.value)}
                onCompositionStart={() => { isComposing.current = true; }}
                onCompositionEnd={() => { isComposing.current = false; }}
                onKeyDown={(event) => {
                  // 部分浏览器在输入法确认选词时会先结束组合输入。
                  if (
                    event.key === "Enter" &&
                    (isComposing.current || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229)
                  ) {
                    event.preventDefault();
                  }
                }}
              />
              <button
                type="submit"
                aria-label="执行搜索"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm transition-colors hover:from-blue-700 hover:to-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 sm:h-12 sm:w-12"
              >
                <MagnifyingGlassIcon aria-hidden="true" width={22} height={22} />
              </button>
            </form>
            <p
              role="status"
              aria-live="polite"
              aria-atomic="true"
              className="mt-2 text-sm font-medium text-blue-800 empty:mt-0"
            >
              {searchTerm.trim() &&
                (matchCount > 0 ? `找到 ${matchCount} 个服务` : "未找到匹配的服务器")}
            </p>
              
            <div className="mt-3 flex min-w-0 flex-col gap-2 text-sm sm:flex-row sm:flex-wrap sm:items-center">
              <span className="font-medium text-gray-600">热门搜索</span>
              <div className="grid min-w-0 grid-cols-4 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
                {["文件操作", "数据库", "网络请求", "AI工具"].map((keyword) => (
                  <button
                    key={keyword}
                    type="button"
                    onClick={() => onSearchChange(keyword)}
                    className="min-h-10 min-w-0 rounded-lg bg-blue-50 px-1 py-2 text-sm font-medium text-blue-800 transition-colors [overflow-wrap:anywhere] hover:bg-blue-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:px-3"
                  >
                    {keyword}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 min-w-0 sm:mt-6">
              <div className="inline-flex max-w-full items-center gap-2 text-sm font-semibold text-blue-800">
                <Sparkles aria-hidden="true" className="h-4 w-4 shrink-0 text-blue-600" />
                <span className="min-w-0 [overflow-wrap:anywhere]">🇨🇳 精选优质 MCP 服务平台</span>
              </div>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600 [overflow-wrap:anywhere] [text-wrap:balance] sm:text-base sm:leading-7">
                {description}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {["✨ 精选推荐", "🔧 高质量工具", "📚 中文文档", "🤝 社区驱动"].map((tag) => (
                  <span
                    key={tag}
                    className="max-w-full rounded-full border border-gray-200 bg-white/70 px-3 py-1 text-xs font-medium text-gray-600 [overflow-wrap:anywhere] sm:text-sm"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* 移动端统计数据 */}
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:hidden">
              {enhancedStats.map((stat, index) => (
                <motion.div
                  key={stat.label}
                  className="min-w-0 rounded-xl border border-gray-200/50 bg-white/60 p-3 shadow-sm backdrop-blur-sm transition-shadow [overflow-wrap:anywhere] hover:shadow-md sm:p-4"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: isVisible ? 1 : 0, y: isVisible ? 0 : 20 }}
                  transition={{ duration: 0.4, delay: 0.05 * index }}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`p-1.5 rounded-lg bg-gradient-to-r ${stat.color} text-white`}>
                      {stat.icon}
                    </div>
                  </div>
                  <AnimatedCounter
                    value={stat.value}
                    className="text-2xl font-bold text-gray-800 mb-1 block"
                  />
                  <Text className="text-sm text-gray-600 font-medium">{stat.label}</Text>
                </motion.div>
              ))}
            </div>
          </div>

          {/* 右侧桌面端统计数据 */}
          <motion.div
            className="hidden min-w-0 lg:col-span-5 lg:block"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: isVisible ? 1 : 0, scale: isVisible ? 1 : 0.95 }}
            transition={{ duration: 0.4 }}
          >
            <div className="relative rounded-3xl border border-blue-100/70 bg-white/70 p-5 shadow-xl shadow-blue-900/5 backdrop-blur-lg xl:p-6">
              {/* 装饰背景 */}
              <div aria-hidden="true" className="absolute right-0 top-0 h-32 w-32 rounded-bl-3xl rounded-tr-3xl bg-gradient-to-bl from-blue-400/10 to-transparent"></div>
              
              <div className="relative z-10">
                <div className="mb-4 flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <Heading as="h3" className="text-xl font-bold text-gray-800">
                    生态数据实时
                  </Heading>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {enhancedStats.map((stat, index) => (
                    <motion.div
                      key={stat.label}
                      className="group relative min-w-0 [overflow-wrap:anywhere]"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: isVisible ? 1 : 0, y: isVisible ? 0 : 12 }}
                      transition={{ duration: 0.4, delay: 0.05 * index }}
                    >
                      <div className="rounded-2xl border border-white/50 bg-gradient-to-br from-white/50 to-white/30 p-3 backdrop-blur-sm transition-shadow group-hover:shadow-lg">
                        <div className="mb-2 flex items-center gap-2">
                          <div className={`p-2 rounded-lg bg-gradient-to-r ${stat.color} text-white shadow-sm`}>
                            {stat.icon}
                          </div>
                        </div>
                        
                        <AnimatedCounter
                          value={stat.value}
                          className={`mb-1 block bg-gradient-to-r bg-clip-text text-3xl font-bold text-transparent ${stat.color}`}
                        />
                        
                        <div className="text-sm text-gray-600 font-semibold">
                          {stat.label}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* 底部说明 */}
                <div className="mt-4 border-t border-blue-100/70 pt-3">
                  <div className="flex items-center gap-2 text-sm text-blue-700">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="font-medium">数据实时更新</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </header>
  );
};
