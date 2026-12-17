"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/config/site-settings";
import { reportPageView, track, finishPendingJob } from "@/lib/site-events";

export function SiteAnalytics() {
  const pathname = usePathname();

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    if (siteConfig.runtimePrivacy.analytics !== "aggregate") return;
    if (window.__mcpAnalyticsInitialized) return;
    window.__mcpAnalyticsInitialized = true;

    const analyticsTags = siteConfig.analyticsTags;
    const { ga4, clarity, cloudflare: token, plausible } = analyticsTags;
    const gtm = (analyticsTags as { gtm?: string }).gtm;

    function append(src: string, attributes: Record<string, string> = {}) {
      if (Array.from(document.scripts).some((existing) => existing.src === src)) return;
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.defer = true;
      for (const [name, value] of Object.entries(attributes)) {
        script.setAttribute(name, value);
      }
      document.head.appendChild(script);
    }

    if (ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () {
        window.dataLayer!.push(arguments);
      };
      const gtag = window.gtag;
      // The site helper owns page views, including client-side navigation.
      gtag("set", { send_page_view: false, page_location: location.origin + location.pathname });
      gtag("js", new Date());
      gtag("config", ga4);
      append(`https://www.googletagmanager.com/gtag/js?id=${ga4}`);
    }

    if (clarity) {
      window.clarity = window.clarity || function () {
        (window.clarity!.q = window.clarity!.q || []).push(arguments);
      };
      append(`https://www.clarity.ms/tag/${clarity}`);
    }

    if (gtm) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      append(`https://www.googletagmanager.com/gtm.js?id=${gtm}`);
    }

    if (token) {
      append("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token }),
      });
    }

    if (plausible?.src && plausible.domain) {
      window.plausible = window.plausible || function () {
        (window.plausible!.q = window.plausible!.q || []).push(arguments);
      };
      append(plausible.src, { "data-domain": plausible.domain });
    }
  }, []);

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    if (process.env.NEXT_PUBLIC_SHIPSITE_EVENTS_KIT === "1") return;
    if (!pathname) return;
    reportPageView(pathname);
  }, [pathname]);

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const onPageHide = () => finishPendingJob("leave");
    const onExport = (event: MouseEvent) => {
      if (event.defaultPrevented || !(event.target instanceof Element)) return;
      const control = event.target.closest("a[download], [data-shipsite-export]");
      if (!control || control.matches(":disabled, [aria-disabled='true']")) return;
      finishPendingJob("download");
      if (process.env.NEXT_PUBLIC_SHIPSITE_EVENTS_KIT !== "1") track("export");
    };
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("click", onExport);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("click", onExport);
    };
  }, []);

  return null;
}
