export interface AnalyticsTags {
  ga4?: string;
  gtm?: string;
  clarity?: string;
  cloudflare?: string;
  plausible?: { src: string; domain: string };
}

interface SiteConfig {
  runtimePrivacy: { analytics: 'aggregate' | 'none' };
  analyticsTags?: AnalyticsTags;
}

export const siteConfig: SiteConfig = {
  runtimePrivacy: { analytics: 'aggregate' },
  analyticsTags: {
    ga4: 'G-TLYNFWH2CH',
    gtm: 'GTM-WHMBHH4D',
    clarity: 'ztz3stsrpb',
    cloudflare: '523c483422f143688cd6dcf61d221335',
    plausible: {
      src: 'https://plausible.shipsolo.io/js/script.js',
      domain: 'mcp-cn.com',
    },
  },
};
