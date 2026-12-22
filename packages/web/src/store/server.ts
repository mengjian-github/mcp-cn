import { ServerInfo } from "@/schema";
import { create } from "zustand";

interface ServerState {
  servers: ServerInfo[];
  loading: boolean;
  error: string | null;
  /** 使用服务端注入的初始数据同步 store（避免 SSR 与客户端渲染不一致） */
  initialize: (servers: ServerInfo[], error: string | null) => void;
  fetchServers: () => Promise<void>;
}

export const useServerStore = create<ServerState>()((set, get) => ({
  servers: [],
  loading: false,
  error: null,
  initialize: (servers, error) => {
    const { loading } = get();
    // 仅在 store 尚未被客户端加载覆盖时同步，避免覆盖进行中的重试。
    if (loading) return;
    set({ servers, error });
  },
  fetchServers: async () => {
    try {
      set({ loading: true, error: null });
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
