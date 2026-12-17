'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode, useEffect } from 'react';

const queryClient = new QueryClient();

export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => {
    // Hydration marker: preview surface checks use it to prove the candidate
    // scripts actually executed instead of only receiving server HTML.
    document.documentElement.setAttribute('data-shipsite-hydrated', '1');
  }, []);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
