"use client";

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { siteConfig } from '@/lib/site-config';
import { canMeasure, eventPath, reportPageView } from '@/utils/site-events';

let initialized = false;
let suspended = false;

export function SiteAnalytics() {
  const pathname = usePathname();

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== 'production' || !pathname) return;

    const append = (src: string, attributes: Record<string, string> = {}) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.referrerPolicy = 'origin';
      for (const [key, value] of Object.entries(attributes)) {
        script.setAttribute(key, value);
      }
      document.head.appendChild(script);
    };

    const sync = () => {
      const allowed = canMeasure();
      const tags = siteConfig.analyticsTags;
      if (initialized && suspended === allowed) {
        suspended = !allowed;
        if (tags?.ga4) window[`ga-disable-${tags.ga4}`] = suspended;
        window.clarity?.(suspended ? 'stop' : 'start');
      }

      if (allowed && tags && !initialized) {
        initialized = true;
        const { ga4, clarity, gtm, cloudflare, plausible } = tags;
        if (ga4 || gtm) {
          window.dataLayer = window.dataLayer || [];
          window.gtag = function () {
            window.dataLayer!.push(arguments);
          };
          // Anonymous measurement: no advertising or analytics storage.
          window.gtag('consent', 'default', {
            analytics_storage: 'denied', ad_storage: 'denied',
            ad_user_data: 'denied', ad_personalization: 'denied',
          });
          // The shared helper owns page_view, including client-side navigation.
          window.gtag('set', {
            send_page_view: false,
            page_location: eventPath(pathname),
            page_referrer: '',
          });
        }
        if (ga4) {
          const gtag = window.gtag!;
          gtag('js', new Date());
          gtag('config', ga4);
          append(`https://www.googletagmanager.com/gtag/js?id=${ga4}`);
        }
        if (clarity) {
          window.clarity = window.clarity || function () {
            (window.clarity!.q = window.clarity!.q || []).push(arguments);
          };
          window.clarity('consent', false);
          append(`https://www.clarity.ms/tag/${clarity}`);
        }
        if (gtm) {
          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
          append(`https://www.googletagmanager.com/gtm.js?id=${gtm}`);
        }
        if (cloudflare) {
          append('https://static.cloudflareinsights.com/beacon.min.js', {
            'data-cf-beacon': JSON.stringify({ token: cloudflare }),
          });
        }
        if (plausible?.src && plausible.domain) {
          window.plausible = window.plausible || function () {
            (window.plausible!.q = window.plausible!.q || []).push(arguments);
          };
          append(plausible.src, { 'data-domain': plausible.domain });
        }
      }
      reportPageView(pathname);
    };

    const onConsent = (event: Event) => {
      const consent: unknown = (event as CustomEvent<unknown>).detail;
      if (typeof consent !== 'boolean') return;
      window.__shipsiteAnalyticsConsent = consent;
      sync();
    };

    window.addEventListener('shipsite:analytics-consent', onConsent);
    sync();
    return () => window.removeEventListener('shipsite:analytics-consent', onConsent);
  }, [pathname]);

  return null;
}
