// @ts-check
import createMDX from "@next/mdx";

const withMDX = createMDX({
  extension: /\.mdx?$/,
  options: {
    remarkPlugins: [],
    rehypePlugins: [],
  },
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  pageExtensions: ["tsx", "ts", "jsx", "js", "md", "mdx"],

  // 性能优化
  experimental: {
    optimizeCss: true,
    scrollRestoration: true,
  },

  // 服务器外部包配置
  serverExternalPackages: ['@supabase/supabase-js'],

  // 图片优化
  images: {
    formats: ['image/webp', 'image/avif'],
    minimumCacheTTL: 60 * 60 * 24 * 7, // 7天
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },

  // 压缩
  compress: true,

  // 安全头和缓存策略
  async headers() {
    const analyticsHeaders = [];
    if (process.env.NEXT_PUBLIC_BUILD_ENV === 'production') {
      // Preserve Next's inline hydration and the existing Monaco loader. Limit
      // external scripts and connections without restricting service logos or guides.
      const scripts = [
        "'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net',
        'https://www.googletagmanager.com', 'https://www.clarity.ms',
        'https://scripts.clarity.ms', 'https://static.cloudflareinsights.com',
        'https://plausible.shipsolo.io',
      ];
      const connections = [
        "'self'", 'https://cdn.jsdelivr.net',
        'https://www.googletagmanager.com', 'https://www.google-analytics.com',
        'https://region1.google-analytics.com', 'https://analytics.google.com',
        'https://region1.analytics.google.com', 'https://*.clarity.ms',
        'https://c.bing.com', 'https://cloudflareinsights.com',
        'https://plausible.shipsolo.io',
      ];
      const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (supabase && /^https:\/\/[a-z0-9.-]+\/?$/i.test(supabase)) {
        const origin = new URL(supabase).origin;
        connections.push(origin, origin.replace('https:', 'wss:'));
      }
      analyticsHeaders.push({
        key: 'Content-Security-Policy',
        value: [
          `script-src ${scripts.join(' ')}`,
          `connect-src ${connections.join(' ')}`,
          "worker-src 'self' blob:",
        ].join('; '),
      });
    }
    return [
      // HTML 文件短缓存策略 - 防止缓存旧版本的资源引用
      {
        source: '/',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, s-maxage=60, stale-while-revalidate=300',
          },
        ],
      },
      {
        source: '/((?!api|_next/static|_next/image|favicon.ico).*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, s-maxage=60, stale-while-revalidate=300',
          },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          ...analyticsHeaders,
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
      // API路由禁用缓存
      {
        source: '/api/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
          {
            key: 'Pragma',
            value: 'no-cache',
          },
          {
            key: 'Expires',
            value: '0',
          },
        ],
      },
      {
        source: '/favicon.ico',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/_next/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },

  // 重定向
  async redirects() {
    return [
      {
        source: '/home',
        destination: '/',
        permanent: true,
      },
      {
        source: '/index',
        destination: '/',
        permanent: true,
      },
    ];
  },

  turbopack: {
    rules: {
      '**/*.svg': {
        loaders: ['@svgr/webpack'],
        as: '*.js',
      },
    },
  },

  // 环境变量
  env: {
    SITE_URL: process.env.SITE_URL || 'https://mcp-cn.com',
  },

  // async rewrites() {
  //   return [
  //     {
  //       source: "/mcp_api/:path*",
  //       destination: "http://localhost:3000/mcp_api/:path*",
  //     },
  //   ];
  // },
};

export default withMDX(nextConfig);
