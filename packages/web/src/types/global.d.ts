interface Window {
  Tea?: {
    event: (event: string, params?: Record<string, unknown>) => void;
  };
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: {
    (...args: unknown[]): void;
    q?: IArguments[];
  };
  plausible?: {
    (name: string, options?: { props: Record<string, string | number | boolean> }): void;
    q?: IArguments[];
  };
  __mcpAnalyticsInitialized?: boolean;
  __shipsiteEvents?: Array<{ name: string; path: string; at: string }>;
}
