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
  description: "MCP Hub 中国专注于精选优质 MCP 服务，不追求大而全，只推荐经过严格筛选的高质量工具。每个服务都经过人工测试验证，为开发者提供最佳的 AI 工具集成体验。",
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
  alternates: {
    canonical: "/",
    languages: {
      "zh-CN": "/",
    },
  },
  openGraph: {
    type: "website",
    locale: "zh_CN",
    url: "https://mcp-cn.com",
    title: "MCP Hub 中国 - 精选优质 MCP 服务平台",
    description: "精选优质 MCP 服务平台，不追求大而全，只推荐经过严格筛选的高质量工具。让 AI 应用真正强大。",
    siteName: "MCP Hub 中国",
    images: [
      {
        url: "/images/og-image.png",
        width: 1200,
        height: 630,
        alt: "MCP Hub 中国 - MCP 生态平台",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "MCP Hub 中国 - 精选优质 MCP 服务平台",
    description: "精选优质 MCP 服务平台，不追求大而全，只推荐经过严格筛选的高质量工具。让 AI 应用真正强大。",
    images: ["/images/twitter-image.png"],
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

        {/* 结构化数据 */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "MCP Hub 中国",
              description: "精选优质 MCP 服务平台，不追求大而全，只推荐最好用的",
              url: "https://mcp-cn.com",
              potentialAction: {
                "@type": "SearchAction",
                target: {
                  "@type": "EntryPoint",
                  urlTemplate: "https://mcp-cn.com/?search={search_term_string}"
                },
                "query-input": "required name=search_term_string"
              },
              publisher: {
                "@type": "Organization",
                name: "MCP Hub 中国",
                url: "https://mcp-cn.com",
                logo: {
                  "@type": "ImageObject",
                  url: "https://mcp-cn.com/logo.png"
                }
              }
            })
          }}
        />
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
        {/* 生产环境隐私安全分析加载器：GTM / Plausible / Clarity / Cloudflare beacon / site_events */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  var host = location.hostname;
                  if (host !== 'mcp-cn.com' && host !== 'www.mcp-cn.com') return;
                  if (window.__shipsiteAnalyticsLoaded) return;
                  window.__shipsiteAnalyticsLoaded = true;
                  var dnt = navigator.doNotTrack === '1' || navigator.doNotTrack === 'yes' || window.doNotTrack === '1' || navigator.msDoNotTrack === '1';
                  var gpc = navigator.globalPrivacyControl === true;
                  if (dnt || gpc || window.__shipsiteConsent === false) return;
                  function add(src, attrs) {
                    var s = document.createElement('script');
                    s.src = src;
                    s.async = true;
                    for (var k in (attrs || {})) s.setAttribute(k, attrs[k]);
                    document.head.appendChild(s);
                    return s;
                  }
                  // GTM (missing vendor only)
                  if (!window.google_tag_manager) {
                    window.dataLayer = window.dataLayer || [];
                    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
                    add('https://www.googletagmanager.com/gtm.js?id=GTM-WHMBHH4D');
                  }
                  // Plausible (missing vendor only)
                  if (!document.querySelector('script[src*="plausible.shipsolo.io"]')) {
                    add('https://plausible.shipsolo.io/js/script.js', { defer: 'defer', 'data-domain': 'mcp-cn.com' });
                  }
                  // Microsoft Clarity (missing vendor only)
                  if (!window.clarity) {
                    add('https://www.clarity.ms/tag/ztz3stsrpb');
                    window._clarityQueue = window._clarityQueue || [];
                    window.clarity = function () { window._clarityQueue.push(arguments); };
                  }
                  // Cloudflare insights beacon
                  if (!document.querySelector('script[data-cf-beacon]')) {
                    var b = document.createElement('script');
                    b.defer = true;
                    b.src = 'https://static.cloudflareinsights.com/beacon.min.js';
                    b.setAttribute('data-cf-beacon', '{"token": "523c483422f143688cd6dcf61d221335"}');
                    (document.body || document.head).appendChild(b);
                  }
                  // page_view to the site's own event endpoint (aggregate mode: no sid, nothing stored in the browser)
                  var props = {};
                  try {
                    var nav = (performance.getEntriesByType('navigation')[0] || {});
                    var refHost = document.referrer ? new URL(document.referrer).hostname : '';
                    if ((!document.referrer || refHost !== host) && nav.type !== 'reload') props.entrance = true;
                    if (refHost && refHost !== host) props.referrer = refHost;
                    var us = new URLSearchParams(location.search).get('utm_source');
                    if (us) props.utm_source = String(us).slice(0, 64);
                  } catch (e) {}
                  var payload = JSON.stringify({ name: 'page_view', path: location.pathname, props: props, sid: '' });
                  try {
                    var blob = new Blob([payload], { type: 'application/json' });
                    if (!(navigator.sendBeacon && navigator.sendBeacon('/api/_site/events', blob))) {
                      fetch('/api/_site/events', { method: 'POST', body: payload, keepalive: true, headers: { 'Content-Type': 'application/json' } });
                    }
                  } catch (e) {}
                } catch (e) {}
              })();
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
