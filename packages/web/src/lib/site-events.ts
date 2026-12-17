import { siteConfig } from "@/config/site-settings";

type Scalar = string | number | boolean;
type Props = Record<string, Scalar>;

export const eventNamePattern = /^[a-z][a-z0-9_]{1,39}$/;
export const workerOnlyEvents = new Set([
  "purchase", "refund", "paid_task", "checkout_started", "checkout_completed", "checkout_error",
]);

const shortCode = /^[a-z0-9][a-z0-9_.-]{0,39}$/i;
const placements = /^(?:header|footer|hero|sidebar|nav|navigation|banner|button|link|card|inline|menu|top|bottom|body|cta|result|export|page)(?:[-_][a-z0-9]{1,12})?$/i;
const moments = new Set(["wait", "limit", "result", "export", "return", "page"]);
const codeKeys = new Set([
  "format", "client", "platform", "relation", "click_name", "reason", "where", "plan_id",
  "offer_id", "capability", "operation", "use", "plan", "product", "source",
]);

export function eventPath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const path = value.split(/[?#]/, 1)[0];
  if (!path || path.length > 256 || !/^\/(?!\/)[a-zA-Z0-9_./~-]*$/.test(path)) return null;
  if (path.split("/").some((part) => part === ".." || part === ".")) return null;
  return path;
}

// The site measures aggregate counts. Never forward arbitrary input, identifiers,
// checkout references, environment values, full URLs or exception messages.
export function eventProps(name: string, input: Record<string, unknown>): Props {
  const props: Props = {};
  if (input.probe === 1 || input.probe === true) props.probe = 1;
  if (input.retry === true) props.retry = true;
  if (name === "page_view" && input.entrance === true) {
    props.entrance = true;
    const host = input.referrer;
    if (typeof host === "string" && host.length <= 100 && /^(?:[a-z0-9-]+\.)+[a-z]{2,24}$/i.test(host)) {
      props.referrer = host.toLowerCase();
    }
    for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content"]) {
      const value = input[key];
      if (typeof value !== "string" || !shortCode.test(value)) continue;
      if (key === "utm_content" && !placements.test(value)) continue;
      if (/^[0-9a-f]{16,}$/i.test(value)) continue;
      props[key] = value;
    }
  }
  for (const [key, value] of Object.entries(input)) {
    if (Object.keys(props).length >= 16) break;
    if (typeof value === "string") {
      if (codeKeys.has(key) && shortCode.test(value)) props[key] = value;
      if (key === "moment" && moments.has(value)) props.moment = value;
      if (key === "variant" && value.length <= 100 && /^[a-z0-9_.-]+:[a-z0-9_.-]+(?:,[a-z0-9_.-]+:[a-z0-9_.-]+)*$/i.test(value)) props.variant = value;
      if (key === "fmt" && /^[a-z0-9]{1,12}(?:\+[a-z0-9]{1,12}){0,3}$/.test(value)) props.fmt = value;
      if (key === "lane" && /^(device|cloud)$/.test(value)) props.lane = value;
      if (key === "outcome" && /^(ok|error|stopped)$/.test(value)) props.outcome = value;
      if (key === "next" && /^(play|download|adjust|retry|another|leave)$/.test(value)) props.next = value;
    }
    if (typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 86400000 &&
        ["ms", "dur_s", "kbps", "duration"].includes(key)) props[key] = value;
  }
  return props;
}

function enabled() {
  return typeof window !== "undefined" && process.env.NEXT_PUBLIC_BUILD_ENV === "production" &&
    siteConfig.runtimePrivacy.analytics === "aggregate";
}

// Use the platform's generated measurement kit when it is present. This
// repository also builds independently, without any platform-generated files.
export function track(name: string, input: Record<string, unknown> = {}, page?: string) {
  if (!enabled() || !eventNamePattern.test(name) || workerOnlyEvents.has(name)) return;
  const path = eventPath(page ?? window.location.pathname);
  if (!path) return;
  const props = eventProps(name, input);
  if (process.env.NEXT_PUBLIC_SHIPSITE_EVENTS_KIT === "1") {
    const kit = require("@/lib/shipsite-events") as { track: (event: string, values: Props) => void };
    kit.track(name, props);
    return;
  }

  const events = window.__shipsiteEvents = window.__shipsiteEvents || [];
  events.push({ name, path, at: new Date().toISOString() });
  const body = JSON.stringify({ name, path, props, sid: "" });
  const endpoint = "/api/_site/events";
  let queued = false;
  try {
    queued = navigator.sendBeacon?.(endpoint, new Blob([body], { type: "application/json" })) ?? false;
  } catch { /* A blocked beacon can still use same-origin fetch. */ }
  if (!queued) {
    void fetch(endpoint, {
      method: "POST", body, keepalive: true, credentials: "omit", referrerPolicy: "no-referrer",
      headers: { "Content-Type": "application/json" },
    }).catch(() => undefined);
  }
  // An unavailable vendor must not prevent first-party delivery or other tags.
  try { window.gtag?.("event", name, { ...props, page_location: location.origin + path }); } catch { /* blocked */ }
  try { window.plausible?.(name, { props }); } catch { /* blocked */ }
  try {
    window.clarity?.("event", name);
    window.clarity?.("set", "funnel_step", name);
  } catch { /* blocked */ }
}

let lastPage: string | undefined;
let attempts = 0;

export function reportPageView(pathname: string) {
  if (!enabled()) return;
  const path = eventPath(pathname);
  if (!path || lastPage === path) return;
  const first = lastPage === undefined;
  finishPendingJob("leave");
  lastPage = path;
  attempts = 0;
  const props: Record<string, unknown> = {};
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (first && navigation?.type !== "reload") {
    let referrer = "";
    try { referrer = document.referrer ? new URL(document.referrer).hostname : ""; } catch { return track("page_view", {}, path); }
    if (!referrer || referrer !== window.location.hostname) {
      props.entrance = true;
      if (referrer) props.referrer = referrer;
      const query = new URLSearchParams(window.location.search);
      for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content"]) {
        props[key] = query.get(key);
      }
    }
  }
  track("page_view", props, path);
}

type Format = "cursor" | "npm" | "json" | "config";
type Failure = "invalid_config" | "missing_server" | "handoff_failed" | "clipboard_failed" | "config_failed";
let pending: { path: string; format: Format; props: Props } | undefined;

export function finishPendingJob(next: "download" | "adjust" | "retry" | "another" | "leave" | "play") {
  if (!enabled() || !pending) return;
  const job = pending;
  pending = undefined;
  track("tool_job", { ...job.props, next }, job.path);
}

// These are instant, local actions. Completion means the requested configuration
// was prepared or handed off, not that a third-party IDE installed a package.
export function beginTask(format: Format) {
  if (!enabled()) return (_reason?: Failure) => undefined;
  const path = window.location.pathname;
  if (pending) {
    const retry = pending.path === path && pending.format === format && pending.props.outcome === "error";
    finishPendingJob(retry ? "retry" : "another");
  }
  const started = performance.now();
  track("task_start", { format, ...(attempts++ > 0 ? { retry: true } : {}) }, path);
  let finished = false;
  return (reason?: Failure) => {
    if (finished) return;
    finished = true;
    const ms = Math.max(0, Math.round(performance.now() - started));
    if (reason) track("task_error", { format, reason }, path);
    else track("task_complete", { format }, path);
    if (pending) finishPendingJob("another");
    pending = {
      path, format,
      props: { outcome: reason ? "error" : "ok", ms, lane: "device", fmt: format, ...(reason ? { reason } : {}) },
    };
  };
}
