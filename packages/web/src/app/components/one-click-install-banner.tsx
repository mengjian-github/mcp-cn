"use client";

import { FC, useState, useEffect } from "react";
import { motion } from "motion/react";
import { isCursorDeeplinkSupported } from "@/utils";

/**
 * Cursor一键安装功能介绍横幅
 */
export const OneClickInstallBanner: FC = () => {
  const [isSupported, setIsSupported] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    setIsSupported(isCursorDeeplinkSupported());
    const dismissed = localStorage.getItem('cursor-banner-dismissed');
    setIsDismissed(dismissed === 'true');
  }, []);

  const handleDismiss = () => {
    setIsDismissed(true);
    localStorage.setItem('cursor-banner-dismissed', 'true');
  };

  if (!isSupported || isDismissed) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="border-b border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-900"
    >
      <div className="mx-auto flex min-h-11 w-full max-w-7xl items-center justify-between gap-2 px-4 sm:px-6">
        <p className="min-w-0 py-2 text-[13px] font-medium leading-5 [overflow-wrap:anywhere] sm:text-sm">
          <span className="hidden sm:inline">悬停服务卡片，</span>点击<span className="sm:hidden">卡片上的</span>{" "}
          <span aria-hidden="true">⚡</span><span className="sr-only">闪电按钮</span>{" "}
          一键安装到 Cursor
        </p>
        <motion.button
          type="button"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-blue-700 transition-colors hover:bg-blue-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          onClick={handleDismiss}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          aria-label="关闭一键安装提示"
          title="关闭提示"
        >
          <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </motion.button>
      </div>
    </motion.div>
  );
};
