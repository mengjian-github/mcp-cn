'use client';

import { useEffect } from 'react';
import { toast } from 'react-hot-toast';

// The API and client share a single build stamp. A new Worker instance
// or a first-time service worker registration does not mean a new release.
const BUILD_TIME = Number(process.env.NEXT_PUBLIC_MCP_BUILD_TIME);

export default function VersionChecker() {
  useEffect(() => {
    if (!BUILD_TIME) return;
    let active = true;
    const checkForUpdates = async () => {
      if (!active || document.hidden) return;
      try {
        const response = await fetch('/api/version', { cache: 'no-store' });
        if (!response.ok) return;
        const { buildTime } = await response.json();
        if (active && Number.isFinite(buildTime) && buildTime > BUILD_TIME) {
          active = false;
          showUpdateNotification();
        }
      } catch {
        // Offline sessions keep their current version.
      }
    };
    const interval = setInterval(checkForUpdates, 5 * 60 * 1000);
    return () => { active = false; clearInterval(interval); };
  }, []);

  const showUpdateNotification = () => {
    toast((t) => (
      <div className="flex flex-col gap-2">
        <div className="font-medium">🎉 发现新版本！</div>
        <div className="text-sm text-gray-600">
          点击刷新按钮获取最新功能和修复
        </div>
        <div className="flex gap-2 mt-2">
          <button
            onClick={() => {
              // 清除所有缓存
              if ('caches' in window) {
                caches.keys().then(names => {
                  names.forEach(name => caches.delete(name));
                });
              }

              // 清除 Service Worker 缓存
              if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
                const messageChannel = new MessageChannel();
                messageChannel.port1.onmessage = () => {
                  window.location.reload();
                };
                navigator.serviceWorker.controller.postMessage(
                  { type: 'CLEAR_CACHE' },
                  [messageChannel.port2]
                );
              } else {
                window.location.reload();
              }
            }}
            className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
          >
            刷新页面
          </button>
          <button
            onClick={() => toast.dismiss(t.id)}
            className="px-3 py-1 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300"
          >
            稍后再说
          </button>
        </div>
      </div>
    ), {
      duration: 0, // 不自动消失
      position: 'top-center',
    });
  };

  return null; // 这个组件不渲染任何内容
}
