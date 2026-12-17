import { Inter } from 'next/font/google';

// 生产构建保留原有字体配置。预览在模块解析阶段替换整个模块，
// 而不是等到渲染时才跳过已经触发下载的字体加载器。
export const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});
