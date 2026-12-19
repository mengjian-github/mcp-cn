'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode } from 'react';
import { isPreview, previewIdentity } from '@/lib/preview/mode';

const queryClient = isPreview
  ? new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          refetchOnWindowFocus: false,
          refetchOnReconnect: false,
        },
        mutations: { retry: false },
      },
    })
  : new QueryClient();

export function Providers({ children, previewRevision, fixtureId }: {
  children: ReactNode;
  previewRevision?: string;
  fixtureId?: string;
}) {
  // Bind hydrated client code to the identity emitted by the server layout.
  if (isPreview || previewRevision !== undefined || fixtureId !== undefined) {
    if (!previewIdentity || previewIdentity.revision !== previewRevision ||
        previewIdentity.fixtureId !== fixtureId ||
        (typeof navigator !== 'undefined' && navigator.serviceWorker?.controller)) {
      return <p role="alert">隔离预览身份或浏览器环境不一致，已停止加载。</p>;
    }
  }
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
