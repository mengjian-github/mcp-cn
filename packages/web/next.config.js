// @ts-check
import createMDX from "@next/mdx";
import { fileURLToPath } from 'node:url';

// 仅接受明确的预览开关。检查 ID、会话 ID 和缺失凭据都不是预览标识。
const preview = process.env.NEXT_PUBLIC_BUILD_ENV === 'preview' ||
  process.env.SHIPSITE_PREVIEW === '1' || process.env.SHIPSITE_PREVIEW === 'true';
if (preview) {
  process.env.NEXT_TELEMETRY_DISABLED = '1';
}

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
    if (preview) {
      return [{
        source: '/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store, max-age=0, must-revalidate' },
          { key: 'CDN-Cache-Control', value: 'no-store' },
          { key: 'X-DNS-Prefetch-Control', value: 'off' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "connect-src 'self'",
              "script-src 'self' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob:",
              "font-src 'self' data:",
              "worker-src 'none'",
              "frame-src 'none'",
              "object-src 'none'",
              "form-action 'none'",
              "base-uri 'self'",
            ].join('; '),
          },
        ],
      }];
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
    MCP_DIRECTORY_PREVIEW: preview ? '1' : '0',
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

if (preview) {
  // 不复用生产构建目录或其中的 fetch / 静态生成缓存。
  nextConfig.distDir = '.next-preview';
  nextConfig.images = { ...nextConfig.images, unoptimized: true };

  // next/font 在编译时下载字体，必须在解析模块时就替换，而非仅在 JSX 中隐藏。
  const systemFont = fileURLToPath(new URL('./src/lib/preview/system-font.ts', import.meta.url));
  nextConfig.webpack = (config, { webpack }) => {
    config.plugins.push(new webpack.NormalModuleReplacementPlugin(
      /^@\/lib\/preview\/site-font$/, systemFont,
    ));
    return config;
  };
  nextConfig.turbopack = {
    ...nextConfig.turbopack,
    resolveAlias: { '@/lib/preview/site-font': './src/lib/preview/system-font.ts' },
  };

  // 在 public 文件匹配前接管旧 SW 的更新请求，绝不返回生产缓存脚本。
  nextConfig.rewrites = async () => ({
    beforeFiles: [
      { source: '/sw.js', destination: '/api/version?retireWorker=1' },
      { source: '/api/servers/register', destination: '/api/servers/increment-use-count' },
    ],
    afterFiles: [],
    fallback: [],
  });
}

export default withMDX(nextConfig);
