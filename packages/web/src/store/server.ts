import { ServerInfo } from "@/schema";
import { create } from "zustand";
import { isPreview } from "@/lib/preview/mode";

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
      if (isPreview) {
        // 浏览器直接读取同一份本地数据，绕开 API 代理、HTTP 缓存及旧 SW。
        const { previewServers } = await import("@/lib/preview/directory");
        set({ servers: previewServers(), loading: false });
        return;
      }
      const response = await fetch("/api/servers?pageSize=100");
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = (await response.json()) as { data?: ServerInfo[] };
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
