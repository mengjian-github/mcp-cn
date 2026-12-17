import { NextResponse } from 'next/server';
import { isPreview } from '@/lib/preview/mode';
import { previewHeaders, previewJson } from '@/lib/preview/http';

// 在构建时生成版本信息
const BUILD_TIME = Date.now();
const VERSION = process.env.npm_package_version || '1.0.0';

export async function GET(request: Request) {
  if (isPreview) {
    if (new URL(request.url).searchParams.get('retireWorker') === '1') {
      // 只用于预览域上已有注册的更新；没有 fetch 监听器，也不读取或填充缓存。
      return new NextResponse(
        `self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
         self.addEventListener('activate', event => event.waitUntil(
           self.clients.claim().then(() => self.registration.unregister())
         ));`,
        { headers: { ...previewHeaders, 'Content-Type': 'application/javascript; charset=utf-8' } },
      );
    }
    return previewJson({ version: 'preview', buildTime: 0, timestamp: 0 });
  }
  return NextResponse.json({
    version: VERSION,
    buildTime: BUILD_TIME,
    timestamp: Date.now()
  }, {
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    }
  });
}
