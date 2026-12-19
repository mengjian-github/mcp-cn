import { ServerInfo } from "@/schema";
import { create } from "zustand";

interface ServerState {
  servers: ServerInfo[];
  loading: boolean;
  error: string | null;
  fetchServers: () => Promise<void>;
}

export const useServerStore = create<ServerState>()((set) => ({
  servers: [],
  loading: false,
  error: null,
  fetchServers: async () => {
    try {
      set({ loading: true, error: null });
      const preview = process.env.NEXT_PUBLIC_DIRECTORY_PREVIEW === "1";
      const url = "/api/servers?pageSize=100";
      const response = preview
        ? await fetch(url, {
            mode: "same-origin",
            credentials: "omit",
            redirect: "error",
            cache: "no-store",
            headers: { Accept: "application/json" },
          })
        : await fetch(url);
      if (preview && response.headers.get("X-MCP-Directory-Preview") !== "1") {
        throw new Error("未收到隔离目录预览数据");
      }
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = (await response.json()) as { code?: number; data?: ServerInfo[] };
      if (preview && (data.code !== 0 || !Array.isArray(data.data) || data.data.length === 0)) {
        throw new Error("目录预览数据缺失或无效");
      }
      set({ servers: data.data ?? [], loading: false });
    } catch (error) {
      console.error("Failed to fetch servers:", error);
      set({
        error: error instanceof Error ? error.message : "获取服务器列表失败",
        loading: false,
      });
    }
  },
}));
