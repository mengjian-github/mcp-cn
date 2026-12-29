type Identity = {
  display_name: string;
  qualified_name: string;
  server_id: number;
};

export const AMAP_SUMMARY =
  "高德地图 MCP 接入与核对指南。用公开地点练习同名筛选、起终点确认和路线复查，区分官方能力与本目录的配置状态。";

export function isAmap(server: Identity): boolean {
  return server.server_id === 82 &&
    server.qualified_name === "@amap/amap-maps-mcp-server" &&
    server.display_name === "高德地图";
}

export function detailHeading(server: Identity): string {
  return isAmap(server) ? "高德地图 MCP" : server.display_name;
}

// Source records use ISO or database timestamps. Keep the source date rather
// than evaluating two relative clocks during SSR and browser hydration.
export function catalogDate(input: string): string {
  const date = /^(\d{4}-\d{2}-\d{2})(?:[T ]|$)/.exec(input)?.[1];
  if (!date) return "未记录";
  const time = Date.parse(date + "T00:00:00Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date
    ? date : "未记录";
}
