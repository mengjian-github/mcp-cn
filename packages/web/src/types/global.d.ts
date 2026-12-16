interface Window {
  Tea?: {
    event: (event: string, params?: Record<string, unknown>) => void;
  };
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: ((...args: unknown[]) => void) & { q?: IArguments[] };
  plausible?: ((...args: unknown[]) => void) & { q?: IArguments[] };
  doNotTrack?: string;
  __shipsiteAnalyticsConsent?: unknown;
  __shipsiteConsent?: unknown;
  __shipsiteProbe?: boolean | number;
  __shipsiteEvents?: Array<{ name: string; path: string; at: string }>;
  [key: `ga-disable-${string}`]: boolean | undefined;
}

interface Navigator {
  readonly globalPrivacyControl?: boolean;
  readonly msDoNotTrack?: string;
}
