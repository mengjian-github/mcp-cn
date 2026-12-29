import { Inter } from "next/font/google";
import type { Metadata, Viewport } from "next";

// 导入基础样式
import "@/styles/global.css";
import "@radix-ui/themes/styles.css";

// 导入组件
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Toaster } from "@/components/toaster";
import { Theme } from "@radix-ui/themes";
import { Providers } from "../components/providers";
import VersionChecker from "@/components/VersionChecker";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

// SEO 元数据配置
export const metadata: Metadata = {
  title: {
    default: "MCP Hub 中国 - 精选优质 MCP 服务平台",
    template: "%s | MCP Hub 中国"
  },
  description: "在 MCP Hub 中国按用途查找服务，对照软件包、配置要求和工具说明。遇到资料不完整的条目，可先核对原始来源。",
  keywords: [
    "MCP",
    "Model Context Protocol",
    "AI工具",
    "人工智能",
    "Cursor",
    "Claude",
    "Windsurf",
    "开源",
    "中国",
    "生态平台",
    "服务发现",
    "API接入",
    "开发者工具"
  ],
  authors: [{ name: "MCP Hub 中国团队" }],
  creator: "MCP Hub 中国团队",
  publisher: "MCP Hub 中国",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL("https://mcp-cn.com"),
  // 不在根布局强制 canonical，避免所有子路由继承首页规范链接；
  // 各页面（首页、详情页、playground）在自身 metadata 中声明 canonical。
  openGraph: {
    type: "website",
    locale: "zh_CN",
    url: "https://mcp-cn.com",
    title: "MCP Hub 中国 - 精选优质 MCP 服务平台",
    description: "按任务找 MCP 服务，核对工具说明、连接条件和资料来源。",
    siteName: "MCP Hub 中国",
    images: [
      {
        url: "/logo.svg",
        alt: "MCP Hub 中国 - MCP 生态平台",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "MCP Hub 中国 - 精选优质 MCP 服务平台",
    description: "按任务找 MCP 服务，核对工具说明、连接条件和资料来源。",
    images: ["/logo.svg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    // 可以在此添加搜索引擎验证代码
    // google: "验证码",
    // baidu: "验证码",
  },
  category: "technology",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#3b82f6" },
    { media: "(prefers-color-scheme: dark)", color: "#1e40af" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" className={`light-theme ${inter.variable}`}>
      <head>
        {/* 预连接到重要的第三方域名 */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />

        {/* Favicon 和图标 */}
        <link rel="icon" href="/favicon.ico" sizes="32x32" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.svg" />
        <link rel="manifest" href="/manifest.json" />

        {/* 其他尺寸的图标 */}
        <link rel="icon" type="image/svg+xml" href="/favicon-16x16.png.svg" sizes="16x16" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" sizes="32x32" />

        <script
          dangerouslySetInnerHTML={{
            __html: `
              // 注册 Service Worker
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js')
                    .then(function(registration) {
                      console.log('SW: 注册成功', registration.scope);
                    })
                    .catch(function(error) {
                      console.log('SW: 注册失败', error);
                    });
                });
              }

              // 处理 chunk 加载失败的情况
              window.addEventListener('error', function(e) {
                const isChunkLoadError = e.message.includes('Loading chunk') ||
                                       e.message.includes('ChunkLoadError') ||
                                       (e.filename && e.filename.includes('/_next/static/chunks/'));

                if (isChunkLoadError && !window.chunkErrorHandled) {
                  window.chunkErrorHandled = true;
                  console.warn('检测到资源加载失败，正在刷新页面...');

                  // 清除可能的缓存
                  if ('caches' in window) {
                    caches.keys().then(function(names) {
                      names.forEach(function(name) {
                        caches.delete(name);
                      });
                    });
                  }

                  // 延迟刷新，避免无限循环
                  setTimeout(function() {
                    window.location.reload();
                  }, 1000);
                }
              });

              // 处理 webpack chunk 加载错误
              if (typeof window !== 'undefined' && window.__webpack_require__) {
                const originalRequire = window.__webpack_require__;
                window.__webpack_require__ = function(moduleId) {
                  try {
                    return originalRequire(moduleId);
                  } catch (error) {
                    if (error.name === 'ChunkLoadError' && !window.chunkErrorHandled) {
                      window.chunkErrorHandled = true;
                      console.warn('检测到 Chunk 加载失败，正在刷新页面...');
                      setTimeout(function() {
                        window.location.reload();
                      }, 1000);
                    }
                    throw error;
                  }
                };
              }
            `,
          }}
        />
      </head>
      <body className={inter.className}>
        <Providers>
          <Theme appearance="light" accentColor="blue">
            <div className="min-h-screen flex flex-col">
              <Header />
              <main className="flex-1">
                {children}
              </main>
              <Footer />
            </div>
          </Theme>
          <Toaster />
          <VersionChecker />
        </Providers>
      </body>
    </html>
  );
}
